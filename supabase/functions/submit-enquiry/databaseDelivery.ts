/** Delivery for siteMode "database": save the enquiry, then send an alert. */
import { type EmailSettings, sendEnquiryEmail } from '../_shared/enquiryEmail.ts'
import { type AcceptedEnquiry, type Acknowledgement, errorCode } from '../_shared/enquiryHandler.ts'

export interface EnquiryRow extends Acknowledgement {
  name: string
  email: string
  phone: string | null
  service: string | null
  message: string
  town: string | null
  preferred_time: string | null
}

interface Dependencies {
  /** Throws if the row was not saved. */
  save: (row: EnquiryRow) => Promise<void>
  email: EmailSettings
  fetch: typeof fetch
  log: (message: string) => void
}

export async function saveAndAlert(enquiry: AcceptedEnquiry, deps: Dependencies): Promise<void> {
  const { values, acknowledgement } = enquiry
  await deps.save({
    name: values.name,
    email: values.email,
    phone: values.phone || null,
    service: values.service || null,
    message: values.message,
    town: values.town || null,
    preferred_time: values.preferredTime || null,
    ...acknowledgement,
  })

  // The enquiry is safe now, so an email problem is logged, not thrown.
  const { alertTo, alertFrom, resendApiKey } = deps.email
  if (!alertTo || !alertFrom || !resendApiKey) {
    deps.log('enquiry: saved, but email alerts are not set up')
    return
  }
  try {
    await sendEnquiryEmail(enquiry, deps.email, false, deps.fetch)
  } catch (error) {
    deps.log(`enquiry: saved, but the email alert failed (${errorCode(error)})`)
  }
}

export async function hashKey(salt: string, kind: string, value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${kind}:${value}`))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
