/**
 * Browser settings for the current mode. All are safe to expose; there are no
 * secrets here. Anything missing becomes an empty string, never an error, and
 * the Supabase settings are not read at all in static mode.
 */
import { isDatabaseMode, isEmailFormMode, showsEnquiryForm } from '../config/siteMode.ts'

export const supabaseSettings = isDatabaseMode
  ? {
      url: (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, ''),
      anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
    }
  : { url: '', anonKey: '' }

export const turnstileSiteKey = showsEnquiryForm ? (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '') : ''

/** Where the enquiry form is sent. Empty means the form is not available. */
export const formEndpoint = getFormEndpoint()

function getFormEndpoint(): string {
  if (isDatabaseMode) {
    const { url, anonKey } = supabaseSettings
    return url && anonKey ? `${url}/functions/v1/submit-enquiry` : ''
  }
  return isEmailFormMode ? (import.meta.env.VITE_EMAIL_FORM_ENDPOINT ?? '') : ''
}
