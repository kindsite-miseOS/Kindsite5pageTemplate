/**
 * The checks every enquiry must pass, shared by both server endpoints:
 *   - supabase/functions/submit-enquiry   siteMode "database"
 *   - functions/api/enquiry.ts            siteMode "static", contactMode "email-form"
 *
 * Each endpoint supplies its own rate limiter and its own `deliver` step (save
 * to the database, or email it). Everything from outside is passed in, so this
 * file runs on Deno, Cloudflare Workers and Node without changes.
 *
 * Logging rule: never log names, contact details, messages, IP addresses,
 * tokens or provider response bodies. Status codes and error codes only.
 */
import {
  cleanEnquiry,
  type EnquiryValues,
  TICKBOX_WORDING,
  TURNSTILE_ACTION,
  validateEnquiry,
} from './enquiryRules.ts'

/** The record that the visitor confirmed they read the notice. Set here, never by the browser. */
export interface Acknowledgement {
  privacy_notice_acknowledged: true
  /** Server time, UTC, ISO 8601. */
  privacy_notice_acknowledged_at: string
  privacy_notice_version: string
  tickbox_wording: string
}

export interface AcceptedEnquiry {
  values: EnquiryValues
  receivedAt: Date
  acknowledgement: Acknowledgement
}

/** Records one attempt and says whether it is within the limit. Throws on failure. */
export type RateLimiter = (
  kind: 'visitor' | 'token' | 'site',
  value: string,
  limit: number,
  windowSeconds: number,
) => Promise<boolean>

export interface HandlerOptions {
  allowedOrigins: string[]
  turnstileSecret: string
  privacyNoticeVersion: string
  /** Names of required settings that are not set. Any at all, and nothing is accepted. */
  missingSettings: string[]
  allowAttempt: RateLimiter
  /** Must throw if the enquiry was not safely delivered: the visitor then sees an error. */
  deliver: (enquiry: AcceptedEnquiry) => Promise<void>
  fetch: typeof fetch
  now: () => Date
  log: (message: string) => void
}

const VISITOR_LIMIT = 5
const VISITOR_WINDOW_SECONDS = 10 * 60
/** Whole-site cap, counted only after Turnstile passes. */
const SITE_LIMIT = 60
const SITE_WINDOW_SECONDS = 60 * 60
/** Turnstile tokens expire after 5 minutes, so this covers their whole life. */
const TOKEN_WINDOW_SECONDS = 15 * 60
const MAX_BODY_BYTES = 40_000
export const NETWORK_TIMEOUT_MS = 8_000

const MESSAGES = {
  generic: 'Sorry, something went wrong and your enquiry was not sent. Please try again, or call us instead.',
  tooMany: 'You have sent several enquiries in a short time. Please wait a few minutes and try again.',
  tooLarge: 'Your enquiry is too long to send. Please shorten your message and try again.',
  spamCheck: 'The spam check did not pass. Please complete it again.',
  versionMismatch:
    'Our privacy notice has been updated. Please refresh this page, read the notice and send your enquiry again.',
}

/** Turns "https://a.co.uk, https://b.co.uk/" into a clean list. */
export function parseOrigins(value: string): string[] {
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean)
}

export async function handleEnquiry(request: Request, options: HandlerOptions): Promise<Response> {
  const { allowAttempt, log } = options
  const origin = request.headers.get('Origin') ?? ''

  // CORS: only this client's own site may use the endpoint from a browser.
  if (!options.allowedOrigins.includes(origin)) {
    return new Response(JSON.stringify({ error: 'Origin not allowed.' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json', Vary: 'Origin' },
    })
  }
  const corsHeaders = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Max-Age': '3600',
    Vary: 'Origin',
  }
  const reply = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    })

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders })
  if (request.method !== 'POST') return reply(405, { error: 'Method not allowed.' })

  // Fail closed: without its settings the endpoint cannot check anything.
  if (options.missingSettings.length > 0) {
    log(`enquiry: refused, settings missing: ${options.missingSettings.join(', ')}`)
    return reply(503, { error: MESSAGES.generic })
  }

  const read = await readJsonObject(request)
  if (read === 'too large') return reply(413, { error: MESSAGES.tooLarge })
  if (read === 'invalid') return reply(400, { error: MESSAGES.generic })
  const { body } = read

  // Honeypot: people never see this field. Look successful, do nothing.
  if (typeof body.extraDetails === 'string' && body.extraDetails.trim() !== '') {
    return reply(200, { ok: true })
  }

  const values = cleanEnquiry(body)
  const fieldErrors = validateEnquiry(values, body.acknowledged)
  if (Object.keys(fieldErrors).length > 0) {
    return reply(422, { error: 'Please check the form and try again.', fieldErrors })
  }
  if (body.privacyNoticeVersion !== options.privacyNoticeVersion) {
    log('enquiry: privacy notice version mismatch; check PRIVACY_NOTICE_VERSION')
    return reply(409, { error: MESSAGES.versionMismatch })
  }

  const token = typeof body.turnstileToken === 'string' ? body.turnstileToken : ''
  if (!token || token.length > 2048) return reply(400, { error: MESSAGES.spamCheck })

  try {
    const ip = clientIp(request)

    // Per-visitor limit first, so nobody can hammer the Turnstile check.
    if (!(await allowAttempt('visitor', ip ?? 'unknown', VISITOR_LIMIT, VISITOR_WINDOW_SECONDS))) {
      return reply(429, { error: MESSAGES.tooMany })
    }
    if (!(await turnstilePasses(token, ip, options))) {
      return reply(403, { error: MESSAGES.spamCheck })
    }
    // Cloudflare rejects reused tokens, but two simultaneous requests can slip
    // through. Accepting each token only once closes that gap.
    if (!(await allowAttempt('token', token, 1, TOKEN_WINDOW_SECONDS))) {
      return reply(403, { error: MESSAGES.spamCheck })
    }
    // Counted after Turnstile, so junk traffic cannot use up the site's cap.
    if (!(await allowAttempt('site', 'all', SITE_LIMIT, SITE_WINDOW_SECONDS))) {
      log('enquiry: whole-site rate limit reached')
      return reply(429, { error: MESSAGES.tooMany })
    }

    const receivedAt = options.now()
    await options.deliver({
      values,
      receivedAt,
      acknowledgement: {
        privacy_notice_acknowledged: true,
        privacy_notice_acknowledged_at: receivedAt.toISOString(),
        privacy_notice_version: options.privacyNoticeVersion,
        tickbox_wording: TICKBOX_WORDING,
      },
    })
    return reply(200, { ok: true })
  } catch (error) {
    log(`enquiry: not delivered (${errorCode(error)})`)
    return reply(500, { error: MESSAGES.generic })
  }
}

type ReadResult = { body: Record<string, unknown> } | 'invalid' | 'too large'

async function readJsonObject(request: Request): Promise<ReadResult> {
  if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) return 'invalid'
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY_BYTES) return 'too large'
  if (!request.body) return 'invalid'
  try {
    const bytes = await readUpTo(request.body, MAX_BODY_BYTES)
    if (!bytes) return 'too large'
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes))
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      ? { body: parsed as Record<string, unknown> }
      : 'invalid'
  } catch {
    return 'invalid'
  }
}

/**
 * Reads the stream piece by piece and gives up, returning null, as soon as it
 * goes over the limit. Content-Length can be missing or wrong, so this is the
 * check that stops a huge request being held in memory.
 */
async function readUpTo(stream: ReadableStream<Uint8Array>, limit: number): Promise<Uint8Array | null> {
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > limit) {
      // Not awaited: the reply should not wait for the sender to stop.
      reader.cancel().catch(() => {})
      return null
    }
    chunks.push(value)
  }

  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return bytes
}

/**
 * Best available visitor address. Cloudflare sets CF-Connecting-IP itself, both
 * on its own Workers and in front of Supabase. The first X-Forwarded-For entry
 * is only a fallback and can be spoofed, which is why Turnstile and the
 * whole-site cap also apply.
 */
function clientIp(request: Request): string | null {
  return (
    request.headers.get('CF-Connecting-IP')?.trim() ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    null
  )
}

async function turnstilePasses(token: string, ip: string | null, options: HandlerOptions): Promise<boolean> {
  const form = new URLSearchParams({ secret: options.turnstileSecret, response: token })
  if (ip) form.set('remoteip', ip)
  const response = await options.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS),
  })
  const result = (await response.json()) as SiteverifyResult
  const reason = turnstileFailure(result, options.allowedOrigins)
  if (!reason) return true
  options.log(`enquiry: Turnstile rejected a submission (${reason})`)
  return false
}

interface SiteverifyResult {
  success?: unknown
  hostname?: unknown
  action?: unknown
  'error-codes'?: unknown
}

/**
 * Why a Turnstile result is not good enough, or null if it is. A token must
 * have been issued on this client's own site, by the enquiry form, so tokens
 * from another site or widget action are refused. There is no exception for
 * local development: list the local origin in ALLOWED_ORIGINS instead.
 */
function turnstileFailure(result: SiteverifyResult, allowedOrigins: string[]): string | null {
  if (result.success !== true) {
    return Array.isArray(result['error-codes']) ? result['error-codes'].join(', ') : 'none given'
  }
  if (result.action !== TURNSTILE_ACTION) return 'action mismatch'

  // Cloudflare returns a hostname with no port, so ports are left out here. The
  // Origin check at the start of the request has already compared them.
  const allowedHostnames = allowedOrigins
    .filter((origin) => URL.canParse(origin))
    .map((origin) => new URL(origin).hostname)
  if (typeof result.hostname !== 'string' || !allowedHostnames.includes(result.hostname.toLowerCase())) {
    return 'hostname mismatch'
  }
  return null
}

/** A short code only: database error text can quote the row, so it is never logged. */
export function errorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    if ('code' in error && typeof error.code === 'string') return error.code
    if (error instanceof Error) return error.name
  }
  return 'unknown'
}
