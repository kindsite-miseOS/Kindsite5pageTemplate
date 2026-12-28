/**
 * The submit-enquiry Edge Function (Deno), used when siteMode is "database".
 * It is the only way an enquiry can get into the database.
 */
import { createClient } from 'npm:@supabase/supabase-js@2'
import { handleEnquiry, parseOrigins } from '../_shared/enquiryHandler.ts'
import { hashKey, saveAndAlert } from './databaseDelivery.ts'

const env = (name: string) => Deno.env.get(name)?.trim() ?? ''
const log = (message: string) => console.error(message)

/**
 * Supabase provides this key to its own functions. Newer projects supply a
 * JSON list of secret keys; older ones supply the service role key.
 */
function serviceKey(): string {
  try {
    const key = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}').default
    if (typeof key === 'string' && key) return key
  } catch {
    log('enquiry: SUPABASE_SECRET_KEYS is not valid JSON')
  }
  return env('SUPABASE_SERVICE_ROLE_KEY')
}

const supabase = createClient(env('SUPABASE_URL'), serviceKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
})

const REQUIRED = ['TURNSTILE_SECRET_KEY', 'RATE_LIMIT_SALT', 'PRIVACY_NOTICE_VERSION']

Deno.serve((request) =>
  handleEnquiry(request, {
    allowedOrigins: parseOrigins(env('ALLOWED_ORIGINS')),
    turnstileSecret: env('TURNSTILE_SECRET_KEY'),
    privacyNoticeVersion: env('PRIVACY_NOTICE_VERSION'),
    missingSettings: REQUIRED.filter((name) => !env(name)),
    fetch,
    now: () => new Date(),
    log,
    // Only salted hashes reach the database, never an IP address or token.
    async allowAttempt(kind, value, limit, windowSeconds) {
      const { data, error } = await supabase.rpc('record_enquiry_attempt', {
        p_key_hash: await hashKey(env('RATE_LIMIT_SALT'), kind, value),
        p_limit: limit,
        p_window_seconds: windowSeconds,
      })
      if (error) throw error
      return data === true
    },
    deliver: (enquiry) =>
      saveAndAlert(enquiry, {
        async save(row) {
          const { error } = await supabase.from('enquiries').insert(row)
          if (error) throw error
        },
        email: {
          alertTo: env('ENQUIRY_ALERT_TO'),
          alertFrom: env('ENQUIRY_ALERT_FROM'),
          resendApiKey: env('RESEND_API_KEY'),
        },
        fetch,
        log,
      }),
  }),
)
