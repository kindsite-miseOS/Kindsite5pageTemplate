/**
 * Rules shared by the enquiry form in the browser and both server endpoints, so
 * every side applies the same limits and wording. Keep this file free of
 * imports: it runs in all three places. The browser check is for convenience
 * only; the server check is the one that counts.
 */

/** Logged with every enquiry. The form shows exactly this sentence. */
export const TICKBOX_WORDING = 'I have read our privacy notice.'

export const TICKBOX_ERROR =
  "Please tick the box to confirm you've read our privacy notice."

/** The form's Turnstile action. The server refuses tokens issued for any other. */
export const TURNSTILE_ACTION = 'enquiry'

/** Must match the length checks in the database migration. */
export const FIELD_LIMITS = {
  name: 100,
  email: 254,
  phone: 30,
  service: 120,
  message: 4000,
  town: 100,
  preferredTime: 100,
} as const

export type EnquiryField = keyof typeof FIELD_LIMITS
export type EnquiryValues = Record<EnquiryField, string>
export type EnquiryErrors = Partial<Record<EnquiryField | 'acknowledged', string>>

export const ENQUIRY_FIELDS = Object.keys(FIELD_LIMITS) as EnquiryField[]

// Deliberately strict: the address is used as the Reply-To of the alert email.
const EMAIL_PATTERN = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/

const LABELS: Record<EnquiryField, string> = {
  name: 'Name',
  email: 'Email',
  phone: 'Phone',
  service: 'Service',
  message: 'Message',
  town: 'Town or postcode',
  preferredTime: 'Preferred date or time',
}

/**
 * Trims every field and turns anything that is not text into an empty string.
 * Only the message may keep line breaks, so no other field can be used to fake
 * extra lines in the email.
 */
export function cleanEnquiry(input: Record<string, unknown>): EnquiryValues {
  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')
  const clean = (value: unknown) => text(value).replace(/\s+/g, ' ')
  return {
    name: clean(input.name),
    email: clean(input.email),
    phone: clean(input.phone),
    service: clean(input.service),
    message: text(input.message),
    town: clean(input.town),
    preferredTime: clean(input.preferredTime),
  }
}

export function validateEnquiry(values: EnquiryValues, acknowledged: unknown): EnquiryErrors {
  const errors: EnquiryErrors = {}

  if (!values.name) errors.name = 'Please enter your name.'
  if (!values.email) errors.email = 'Please enter your email address.'
  else if (!EMAIL_PATTERN.test(values.email)) {
    errors.email = 'Please enter an email address like name@example.co.uk.'
  }
  if (!values.message) errors.message = 'Please tell us how we can help.'

  for (const field of ENQUIRY_FIELDS) {
    if (values[field].length > FIELD_LIMITS[field]) {
      errors[field] = `${LABELS[field]} must be ${FIELD_LIMITS[field]} characters or fewer.`
    }
  }

  if (acknowledged !== true) errors.acknowledged = TICKBOX_ERROR
  return errors
}
