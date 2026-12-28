import type { EnquiryErrors, EnquiryValues } from '../../supabase/functions/_shared/enquiryRules.ts'
import { siteConfig } from '../config/siteConfig.ts'
import { formEndpoint } from './env.ts'

export type SubmitResult =
  | { ok: true }
  | { ok: false; message: string; fieldErrors?: EnquiryErrors }

interface Submission {
  values: EnquiryValues
  acknowledged: boolean
  turnstileToken: string
  extraDetails: string
}

/** Sends the form to the current mode's server endpoint. Both accept the same request. */
export async function submitEnquiry(submission: Submission): Promise<SubmitResult> {
  const fallback = siteConfig.form.errorMessage
  try {
    const response = await fetch(formEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...submission.values,
        acknowledged: submission.acknowledged,
        privacyNoticeVersion: siteConfig.privacy.version,
        turnstileToken: submission.turnstileToken,
        extraDetails: submission.extraDetails,
      }),
      signal: AbortSignal.timeout(30_000),
    })
    if (response.ok) return { ok: true }

    const body = (await response.json()) as { error?: unknown; fieldErrors?: EnquiryErrors }
    // 5xx errors use the client's own wording; the rest explain what to do.
    const message = response.status < 500 && typeof body.error === 'string' ? body.error : fallback
    return { ok: false, message, fieldErrors: body.fieldErrors }
  } catch {
    return { ok: false, message: fallback }
  }
}
