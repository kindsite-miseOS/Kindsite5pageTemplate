/**
 * Browser settings for the current mode. All are safe to expose; there are no
 * secrets here. Anything missing becomes an empty string, never an error.
 *
 * __DATABASE_MODE__ is fixed at build time, so static builds never contain the
 * Supabase settings, even if they are set where the site is built.
 */
import { isEmailFormMode, showsEnquiryForm } from '../config/siteMode.ts'

export const supabaseSettings = __DATABASE_MODE__
  ? {
      url: (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, ''),
      anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
    }
  : { url: '', anonKey: '' }

export const turnstileSiteKey = showsEnquiryForm ? (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '') : ''

/** Where the enquiry form is sent. Empty means the form is not available. */
export const formEndpoint = getFormEndpoint()

function getFormEndpoint(): string {
  if (__DATABASE_MODE__) {
    const { url, anonKey } = supabaseSettings
    return url && anonKey ? `${url}/functions/v1/submit-enquiry` : ''
  }
  return isEmailFormMode ? (import.meta.env.VITE_EMAIL_FORM_ENDPOINT ?? '') : ''
}
