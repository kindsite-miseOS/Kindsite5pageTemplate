/**
 * The email-only enquiry endpoint, used when siteMode is "static" and
 * contactMode is "email-form". Nothing is stored: the enquiry is emailed to the
 * business with the privacy notice record in the footer.
 *
 * On Cloudflare Pages this file is served at /api/enquiry automatically. It can
 * also be deployed on its own as a Worker: see "Email-form endpoint" in the
 * README. In the other modes its secrets are not set, so it refuses everything.
 */
import { sendEnquiryEmail } from '../../supabase/functions/_shared/enquiryEmail.ts'
import { handleEnquiry, parseOrigins, type RateLimiter } from '../../supabase/functions/_shared/enquiryHandler.ts'

type Env = Partial<
  Record<
    | 'ALLOWED_ORIGINS'
    | 'TURNSTILE_SECRET_KEY'
    | 'PRIVACY_NOTICE_VERSION'
    | 'ENQUIRY_ALERT_TO'
    | 'ENQUIRY_ALERT_FROM'
    | 'RESEND_API_KEY',
    string
  >
>

const REQUIRED = [
  'TURNSTILE_SECRET_KEY',
  'PRIVACY_NOTICE_VERSION',
  'ENQUIRY_ALERT_TO',
  'ENQUIRY_ALERT_FROM',
  'RESEND_API_KEY',
] as const

/**
 * Best effort only. Each running copy of the Worker counts separately and
 * forgets everything when it stops. A Cloudflare WAF rate limiting rule is
 * mandatory for every client using this endpoint (see SPINUP-CHECKLIST.md). Held in memory, never written anywhere.
 */
export function createMemoryLimiter(now: () => number = Date.now): RateLimiter {
  const attempts = new Map<string, { count: number; resetsAt: number }>()
  return async (kind, value, limit, windowSeconds) => {
    const time = now()
    for (const [key, entry] of attempts) if (entry.resetsAt <= time) attempts.delete(key)

    const key = `${kind}:${value}`
    const entry = attempts.get(key) ?? { count: 0, resetsAt: time + windowSeconds * 1000 }
    if (entry.count >= limit) return false
    attempts.set(key, { ...entry, count: entry.count + 1 })
    return true
  }
}

const memoryLimiter = createMemoryLimiter()

export function handleEmailForm(
  request: Request,
  env: Env,
  { allowAttempt = memoryLimiter, fetcher = (...args: Parameters<typeof fetch>) => fetch(...args) } = {},
): Promise<Response> {
  const setting = (name: keyof Env) => env[name]?.trim() ?? ''
  return handleEnquiry(request, {
    allowedOrigins: parseOrigins(setting('ALLOWED_ORIGINS')),
    turnstileSecret: setting('TURNSTILE_SECRET_KEY'),
    privacyNoticeVersion: setting('PRIVACY_NOTICE_VERSION'),
    missingSettings: REQUIRED.filter((name) => !setting(name)),
    allowAttempt,
    // Throws if the provider does not accept the email, so the visitor sees an
    // error instead of a false success. There is no other copy to fall back on.
    deliver: (enquiry) =>
      sendEnquiryEmail(
        enquiry,
        {
          alertTo: setting('ENQUIRY_ALERT_TO'),
          alertFrom: setting('ENQUIRY_ALERT_FROM'),
          resendApiKey: setting('RESEND_API_KEY'),
        },
        true,
        fetcher,
      ),
    fetch: fetcher,
    now: () => new Date(),
    log: (message) => console.error(message),
  })
}

/** Cloudflare Pages Functions entry point. */
export const onRequest = (context: { request: Request; env: Env }) => handleEmailForm(context.request, context.env)

/** Standalone Cloudflare Worker entry point. */
export default {
  fetch: (request: Request, env: Env) => handleEmailForm(request, env),
}
