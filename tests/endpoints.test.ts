/** Checks for both server endpoints, with the network and database faked. */
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryLimiter, handleEmailForm } from '../functions/api/enquiry.ts'
import { type HandlerOptions, handleEnquiry } from '../supabase/functions/_shared/enquiryHandler.ts'
import { FIELD_LIMITS, TICKBOX_ERROR, TICKBOX_WORDING } from '../supabase/functions/_shared/enquiryRules.ts'
import { type EnquiryRow, hashKey, saveAndAlert } from '../supabase/functions/submit-enquiry/databaseDelivery.ts'

const ORIGIN = 'https://client.co.uk'
const email = { alertTo: 'owner@client.co.uk', alertFrom: 'web@client.co.uk', resendApiKey: 'key' }
const enquiry = {
  name: ' Sam Smith ',
  email: 'sam@visitor.co.uk',
  phone: '01234 567890',
  service: 'Leaks',
  message: 'Hello\nprivacy_notice_version: forged',
  acknowledged: true,
  privacyNoticeVersion: 'v1',
  turnstileToken: 'token-1',
  extraDetails: '',
}

const request = (body: unknown = enquiry, init: RequestInit = {}) =>
  new Request('https://endpoint.example/', {
    method: 'POST',
    body: JSON.stringify(body),
    ...init,
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.1', ...init.headers },
  })

/** What Cloudflare says about a good token from the form on the client's site. */
const goodToken: Record<string, unknown> = { success: true, hostname: 'client.co.uk', action: 'enquiry', 'error-codes': [] }

/** Answers as Cloudflare and Resend would, and records the emails sent. */
function fakeNetwork({ siteverify = goodToken, emailStatus = 200 } = {}) {
  const emails: Record<string, unknown>[] = []
  const fetcher = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    if (String(url).includes('siteverify')) {
      return Response.json(siteverify)
    }
    emails.push(JSON.parse(String(init?.body)))
    return Response.json({}, { status: emailStatus })
  }) as unknown as typeof fetch
  return { fetcher, emails }
}

const env = {
  ALLOWED_ORIGINS: `${ORIGIN}, https://www.client.co.uk/`,
  TURNSTILE_SECRET_KEY: 'secret',
  PRIVACY_NOTICE_VERSION: 'v1',
  ENQUIRY_ALERT_TO: email.alertTo,
  ENQUIRY_ALERT_FROM: email.alertFrom,
  RESEND_API_KEY: email.resendApiKey,
}

function emailForm(network = fakeNetwork(), settings: Partial<typeof env> = env) {
  const allowAttempt = createMemoryLimiter()
  return (req: Request) => handleEmailForm(req, settings, { allowAttempt, fetcher: network.fetcher })
}

function database(network = fakeNetwork(), { saveFails = false } = {}) {
  const rows: EnquiryRow[] = []
  const logs: string[] = []
  const options: HandlerOptions = {
    allowedOrigins: [ORIGIN, 'https://www.client.co.uk'],
    turnstileSecret: 'secret',
    privacyNoticeVersion: 'v1',
    missingSettings: [],
    allowAttempt: createMemoryLimiter(),
    fetch: network.fetcher,
    now: () => new Date('2026-07-01T12:00:00Z'),
    log: (message) => logs.push(message),
    deliver: (accepted) =>
      saveAndAlert(accepted, {
        save: async (row) => {
          if (saveFails) throw Object.assign(new Error('row for sam@visitor.co.uk'), { code: '23514' })
          rows.push(row)
        },
        email,
        fetch: network.fetcher,
        log: (message) => logs.push(message),
      }),
  }
  return { rows, logs, send: (req: Request) => handleEnquiry(req, options) }
}

describe('checks shared by both endpoints', () => {
  it('refuses other origins, including requests with none', async () => {
    const send = emailForm()
    expect((await send(request(enquiry, { headers: { Origin: 'https://evil.example' } }))).status).toBe(403)
    const refused = await send(request(enquiry, { headers: { Origin: '' } }))
    expect(refused.status).toBe(403)
    expect(refused.headers.get('Access-Control-Allow-Origin')).toBeNull()
  })
  it('answers preflight for an allowed origin and refuses other methods', async () => {
    const send = emailForm()
    const preflight = await send(request(undefined, { method: 'OPTIONS', body: null }))
    expect([preflight.status, preflight.headers.get('Access-Control-Allow-Origin')]).toEqual([204, ORIGIN])
    expect((await send(request(undefined, { method: 'GET', body: null }))).status).toBe(405)
  })
  it.each([false, 'true', 1, undefined])('refuses an acknowledgement of %j', async (acknowledged) => {
    const network = fakeNetwork()
    const response = await emailForm(network)(request({ ...enquiry, acknowledged }))
    expect(response.status).toBe(422)
    expect((await response.json()).fieldErrors.acknowledged).toBe(TICKBOX_ERROR)
    expect(network.fetcher).not.toHaveBeenCalled()
  })
  it('refuses missing, over-long and badly formed fields', async () => {
    const response = await emailForm()(
      request({ ...enquiry, name: '  ', email: 'a@b.co\nBcc: x@y.co', message: 'x'.repeat(4001) }),
    )
    expect(Object.keys((await response.json()).fieldErrors)).toEqual(['name', 'email', 'message'])
  })
  it('refuses a mismatched privacy notice version', async () => {
    expect((await emailForm()(request({ ...enquiry, privacyNoticeVersion: 'old' }))).status).toBe(409)
  })
  it('refuses missing, invalid and reused Turnstile tokens', async () => {
    expect((await emailForm()(request({ ...enquiry, turnstileToken: '' }))).status).toBe(400)
    expect((await emailForm(fakeNetwork({ siteverify: { success: false, 'error-codes': ['timeout-or-duplicate'] } }))(request())).status).toBe(403)
    const send = emailForm()
    expect((await send(request())).status).toBe(200)
    expect((await send(request())).status).toBe(403)
  })
  it('pretends to accept a filled honeypot but sends nothing', async () => {
    const network = fakeNetwork()
    const response = await emailForm(network)(request({ ...enquiry, extraDetails: 'spam' }))
    expect([response.status, await response.json()]).toEqual([200, { ok: true }])
    expect(network.fetcher).not.toHaveBeenCalled()
  })
  it('allows five enquiries per visitor in ten minutes', async () => {
    const send = emailForm()
    const statuses: number[] = []
    for (let i = 0; i < 6; i++) statuses.push((await send(request({ ...enquiry, turnstileToken: `t${i}` }))).status)
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429])
  })
  it('refuses everything when a required secret is missing', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await emailForm(fakeNetwork(), { ...env, TURNSTILE_SECRET_KEY: '' })(request())).status).toBe(503)
    expect((await emailForm(fakeNetwork(), {})(request())).status).toBe(403)
    error.mockRestore()
  })
})

describe.each([
  ['email-form endpoint', (network: ReturnType<typeof fakeNetwork>) => emailForm(network)],
  ['database endpoint', (network: ReturnType<typeof fakeNetwork>) => database(network).send],
])('Turnstile hostname and action: %s', (_name, endpoint) => {
  const statusFor = async (changes: Record<string, unknown>) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const response = await endpoint(fakeNetwork({ siteverify: { ...goodToken, ...changes } }))(request())
    error.mockRestore()
    return { status: response.status, error: ((await response.json()) as { error?: string }).error }
  }
  const refused = { status: 403, error: 'The spam check did not pass. Please complete it again.' }

  it('accepts a token from any allowed host, whatever its letter case', async () => {
    expect((await statusFor({})).status).toBe(200)
    expect((await statusFor({ hostname: 'www.client.co.uk' })).status).toBe(200)
    expect((await statusFor({ hostname: 'Client.CO.UK' })).status).toBe(200)
  })
  it.each([
    'evil.example', 'example.com', 'client.co.uk.evil.example', 'shop.client.co.uk', '', undefined, null, 42,
  ])('refuses hostname %j even when success is true', async (hostname) => {
    expect(await statusFor({ hostname })).toEqual(refused)
  })
  it.each(['login', 'Enquiry', '', undefined, null])('refuses action %j', async (action) => {
    expect(await statusFor({ action })).toEqual(refused)
  })
})

it('logs only a short reason for a hostname or action mismatch', async () => {
  const logsFor = async (changes: Record<string, unknown>) => {
    const { logs, send } = database(fakeNetwork({ siteverify: { ...goodToken, ...changes } }))
    await send(request())
    return logs
  }
  expect(await logsFor({ hostname: 'evil.example' })).toEqual([
    'enquiry: Turnstile rejected a submission (hostname mismatch)',
  ])
  expect(await logsFor({ action: 'login' })).toEqual(['enquiry: Turnstile rejected a submission (action mismatch)'])
})

it('allows a local origin only when it is listed, ignoring its port', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const local = 'http://localhost:5173'
  const network = fakeNetwork({ siteverify: { ...goodToken, hostname: 'localhost' } })
  const fromLocal = () => request(enquiry, { headers: { Origin: local } })
  expect((await emailForm(network, { ...env, ALLOWED_ORIGINS: local })(fromLocal())).status).toBe(200)
  expect((await emailForm(network)(request())).status).toBe(403)
  error.mockRestore()
})

describe('request size', () => {
  const LIMIT = 40_000
  /** JSON padded with spaces, which are valid after the closing bracket. */
  const paddedTo = (size: number) => JSON.stringify(enquiry).padEnd(size, ' ')
  /** Sends no Content-Length, and counts how many chunks were taken. */
  const chunked = (body: string, chunkSize = 10_000) => {
    const bytes = new TextEncoder().encode(body)
    const state = { chunksRead: 0, cancelled: false }
    const stream = new ReadableStream<Uint8Array>(
      {
        pull(controller) {
          const start = state.chunksRead * chunkSize
          if (start >= bytes.length) return controller.close()
          state.chunksRead += 1
          controller.enqueue(bytes.slice(start, start + chunkSize))
        },
        cancel() {
          state.cancelled = true
        },
      },
      { highWaterMark: 0 },
    )
    const init = { body: stream, duplex: 'half' } as RequestInit
    return { state, request: request(undefined, init) }
  }

  it('stops reading an oversized chunked body early and returns 413', async () => {
    const { state, request: big } = chunked('x'.repeat(1_000_000))
    expect(big.headers.get('Content-Length')).toBeNull()
    const network = fakeNetwork()
    const response = await emailForm(network)(big)
    expect(response.status).toBe(413)
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN)
    expect(await response.json()).toEqual({
      error: 'Your enquiry is too long to send. Please shorten your message and try again.',
    })
    expect(state).toEqual({ chunksRead: 5, cancelled: true })
    expect(network.fetcher).not.toHaveBeenCalled()
  })
  it('accepts exactly 40,000 bytes and refuses one more', async () => {
    expect((await emailForm()(chunked(paddedTo(LIMIT)).request)).status).toBe(200)
    expect((await emailForm()(chunked(paddedTo(LIMIT + 1)).request)).status).toBe(413)
  })
  it('counts bytes, not characters', async () => {
    const body = JSON.stringify({ ...enquiry, message: '£'.repeat(20_000) })
    expect(body.length).toBeLessThan(LIMIT)
    expect((await emailForm()(chunked(body).request)).status).toBe(413)
  })
  it('refuses an oversized Content-Length without reading the body', async () => {
    const { state, request: big } = chunked(paddedTo(100))
    big.headers.set('Content-Length', String(LIMIT + 1))
    expect((await emailForm()(big)).status).toBe(413)
    expect(state.chunksRead).toBe(0)
  })
  it('still answers 400 for no body, invalid JSON and the wrong content type', async () => {
    expect((await emailForm()(request(undefined, { body: null }))).status).toBe(400)
    expect((await emailForm()(chunked('{"name":').request)).status).toBe(400)
    expect((await emailForm()(request(enquiry, { headers: { 'Content-Type': 'text/plain' } }))).status).toBe(400)
  })
})

describe('database mode', () => {
  it('saves the enquiry with the four server-set privacy fields', async () => {
    const network = fakeNetwork()
    const { rows, send } = database(network)
    const forged = { ...enquiry, privacy_notice_acknowledged_at: '1999-01-01', tickbox_wording: 'forged' }
    expect((await send(request(forged))).status).toBe(200)
    expect(rows).toEqual([
      {
        name: 'Sam Smith',
        email: 'sam@visitor.co.uk',
        phone: '01234 567890',
        service: 'Leaks',
        message: enquiry.message,
        town: null,
        preferred_time: null,
        privacy_notice_acknowledged: true,
        privacy_notice_acknowledged_at: '2026-07-01T12:00:00.000Z',
        privacy_notice_version: 'v1',
        tickbox_wording: 'I have read our privacy notice.',
      },
    ])
    expect(network.emails[0]).toMatchObject({ to: [email.alertTo], reply_to: 'sam@visitor.co.uk' })
    expect(JSON.stringify(network.emails[0])).not.toContain('token-1')
  })
  it('still succeeds when the alert email fails, and logs no personal data', async () => {
    const { rows, logs, send } = database(fakeNetwork({ emailStatus: 500 }))
    expect((await send(request())).status).toBe(200)
    expect(rows).toHaveLength(1)
    expect(logs).toEqual(['enquiry: saved, but the email alert failed (EMAIL_HTTP_500)'])
  })
  it('shows an error when saving fails, and logs only a code', async () => {
    const { logs, send } = database(fakeNetwork(), { saveFails: true })
    expect((await send(request())).status).toBe(500)
    expect(logs).toEqual(['enquiry: not delivered (23514)'])
  })
  it('makes salted 64-character hashes for rate limiting', async () => {
    const hash = await hashKey('salt', 'visitor', '192.0.2.1')
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(await hashKey('other', 'visitor', '192.0.2.1')).not.toBe(hash)
  })
})

describe('email-form mode', () => {
  it('emails the enquiry with the four server-set privacy fields in the footer', async () => {
    const network = fakeNetwork()
    expect((await emailForm(network)(request())).status).toBe(200)
    const sent = network.emails[0]!
    expect(sent).toMatchObject({
      to: [email.alertTo],
      reply_to: 'sam@visitor.co.uk',
      subject: 'New website enquiry from Sam Smith',
    })
    const text = String(sent.text)
    const footer = text.slice(text.indexOf('PRIVACY NOTICE RECORD'))
    expect(footer).toContain('privacy_notice_acknowledged: true\n')
    expect(footer).toMatch(/privacy_notice_acknowledged_at: \d{4}-\d\d-\d\dT[\d:.]+Z\n/)
    expect(footer).toContain('privacy_notice_version: v1\n')
    expect(footer).toContain('tickbox_wording: I have read our privacy notice.\n')
    // The visitor's own text is quoted, so it cannot pass for the footer.
    expect(text).toContain('> privacy_notice_version: forged')
  })
  it('shows an error when the email is not accepted', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await emailForm(fakeNetwork({ emailStatus: 422 }))(request())).status).toBe(500)
    error.mockRestore()
  })
})

describe('wording and limits', () => {
  it('uses the exact approved wording', () => {
    expect(TICKBOX_WORDING).toBe('I have read our privacy notice.')
    expect(TICKBOX_ERROR).toBe("Please tick the box to confirm you've read our privacy notice.")
  })
  it('matches the length limits in the database', () => {
    const sql = readFileSync('supabase/migrations/0001_standard_template.sql', 'utf8')
    const columns = { ...FIELD_LIMITS, preferred_time: FIELD_LIMITS.preferredTime, preferredTime: undefined }
    for (const [column, limit] of Object.entries(columns)) {
      if (limit) expect(sql).toMatch(new RegExp(`\\(char_length\\(${column}\\) (<=|between \\d+ and) ${limit}\\)`))
    }
  })
})
