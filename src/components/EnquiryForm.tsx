import { type FormEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import {
  cleanEnquiry,
  type EnquiryErrors,
  type EnquiryField,
  type EnquiryValues,
  FIELD_LIMITS,
  validateEnquiry,
} from '../../supabase/functions/_shared/enquiryRules.ts'
import { siteConfig } from '../config/siteConfig.ts'
import { formEndpoint, turnstileSiteKey } from '../lib/env.ts'
import { pagesOf, telHref } from '../lib/site.ts'
import { submitEnquiry } from '../lib/submitEnquiry.ts'
import { TurnstileWidget } from './TurnstileWidget.tsx'

const { fields, optionalTextFields, successMessage } = siteConfig.form
const serviceNames = pagesOf('services')[0]?.services.map((service) => service.name) ?? []
const emptyValues = cleanEnquiry({})

/**
 * Keeps what the visitor typed if they follow the privacy notice link and come
 * back. In memory only: nothing is written to the device.
 */
let draft = emptyValues

type FormState = 'ready' | 'sending' | 'sent'
type FocusTarget = EnquiryField | 'acknowledged'

/** Top to bottom order on the page, so focus goes to the first problem. */
const FOCUS_ORDER: FocusTarget[] = [
  'name', 'email', 'phone', 'service', 'town', 'preferredTime', 'message', 'acknowledged',
]

export function EnquiryForm() {
  const [values, setValues] = useState<EnquiryValues>(draft)
  const [acknowledged, setAcknowledged] = useState(false)
  const [extraDetails, setExtraDetails] = useState('')
  const [errors, setErrors] = useState<EnquiryErrors>({})
  const [formError, setFormError] = useState('')
  const [state, setState] = useState<FormState>('ready')
  const [token, setToken] = useState<string | null>(null)
  const [widgetKey, setWidgetKey] = useState(0)
  const [isScriptBlocked, setIsScriptBlocked] = useState(false)
  const statusRef = useRef<HTMLDivElement>(null)

  const onUnavailable = useCallback(() => setIsScriptBlocked(true), [])

  // Without spam protection the form must not send, so it switches itself off.
  const isAvailable = Boolean(turnstileSiteKey && formEndpoint) && !isScriptBlocked

  useEffect(() => {
    if (state === 'sent') statusRef.current?.focus()
  }, [state])

  const clearError = (field: FocusTarget) => setErrors((current) => ({ ...current, [field]: undefined }))

  const update = (field: EnquiryField, value: string) => {
    draft = { ...values, [field]: value }
    setValues(draft)
    clearError(field)
  }

  const showErrors = (found: EnquiryErrors) => {
    setErrors(found)
    const first = FOCUS_ORDER.find((field) => found[field])
    if (first) document.getElementById(`enquiry-${first}`)?.focus()
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!isAvailable || state === 'sending') return

    setFormError('')
    const cleaned = cleanEnquiry(values)
    const found = validateEnquiry(cleaned, acknowledged)
    if (Object.keys(found).length > 0) return showErrors(found)
    setErrors({})
    if (!token) return setFormError('Please wait for the spam check to finish, then try again.')

    setState('sending')
    const result = await submitEnquiry({ values: cleaned, acknowledged, turnstileToken: token, extraDetails })
    if (result.ok) {
      draft = emptyValues
      setState('sent')
      return
    }
    // Everything typed stays put. The token is used up, so fetch a new one.
    setState('ready')
    setToken(null)
    setWidgetKey((key) => key + 1)
    setFormError(result.message)
    if (result.fieldErrors) showErrors(result.fieldErrors)
  }

  const fieldProps = (field: EnquiryField) => ({
    id: `enquiry-${field}`,
    name: field,
    value: values[field],
    className: 'field',
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `enquiry-${field}-error` : undefined,
    onChange: (event: { target: { value: string } }) => update(field, event.target.value),
  })

  return (
    <>
      {!isAvailable && (
        <div role="alert" className="mb-8 rounded-card border-2 border-danger p-5">
          <p className="font-bold">The enquiry form is not available at the moment.</p>
          <p className="mt-1">
            Please call{' '}
            <a href={telHref} className="link">
              {siteConfig.phone}
            </a>{' '}
            or email{' '}
            <a href={`mailto:${siteConfig.displayEmail}`} className="link break-words">
              {siteConfig.displayEmail}
            </a>{' '}
            instead.
          </p>
        </div>
      )}

      {state !== 'sent' && (
        <form noValidate onSubmit={onSubmit} aria-label="Enquiry form">
          <fieldset disabled={!isAvailable} className="space-y-6">
            <Field field="name" label="Name" error={errors.name}>
              <input {...fieldProps('name')} type="text" autoComplete="name" maxLength={FIELD_LIMITS.name} required />
            </Field>
            <Field field="email" label="Email" error={errors.email}>
              <input {...fieldProps('email')} type="email" autoComplete="email" maxLength={FIELD_LIMITS.email} required />
            </Field>
            {fields.phone && (
              <Field field="phone" label="Phone" optional error={errors.phone}>
                <input {...fieldProps('phone')} type="tel" autoComplete="tel" maxLength={FIELD_LIMITS.phone} />
              </Field>
            )}
            {fields.service && (
              <Field field="service" label="What do you need help with?" optional error={errors.service}>
                <select {...fieldProps('service')}>
                  <option value="">Please choose</option>
                  {serviceNames.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                  <option>Other</option>
                </select>
              </Field>
            )}
            {optionalTextFields.includes('town') && (
              <Field field="town" label="Town or postcode" optional error={errors.town}>
                <input {...fieldProps('town')} type="text" maxLength={FIELD_LIMITS.town} />
              </Field>
            )}
            {optionalTextFields.includes('preferredTime') && (
              <Field field="preferredTime" label="Preferred date or time" optional error={errors.preferredTime}>
                <input {...fieldProps('preferredTime')} type="text" maxLength={FIELD_LIMITS.preferredTime} />
              </Field>
            )}
            <Field field="message" label="Message" error={errors.message}>
              <textarea {...fieldProps('message')} rows={6} maxLength={FIELD_LIMITS.message} required />
            </Field>

            <div className="extra-details" aria-hidden="true">
              <label htmlFor="enquiry-extra-details">Leave this empty</label>
              <input
                id="enquiry-extra-details"
                name="extraDetails"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={extraDetails}
                onChange={(event) => setExtraDetails(event.target.value)}
              />
            </div>

            {/* An acknowledgement, not consent. The wording is logged with every
                enquiry (TICKBOX_WORDING), so do not change it here alone. */}
            <div>
              <div className="flex items-start gap-3">
                <input
                  id="enquiry-acknowledged"
                  name="acknowledged"
                  type="checkbox"
                  className="mt-0.5 size-6 shrink-0 accent-primary"
                  checked={acknowledged}
                  onChange={(event) => {
                    setAcknowledged(event.target.checked)
                    clearError('acknowledged')
                  }}
                  aria-invalid={errors.acknowledged ? true : undefined}
                  aria-describedby={errors.acknowledged ? 'enquiry-acknowledged-error' : undefined}
                  required
                />
                <label htmlFor="enquiry-acknowledged">
                  I have read our <Link to="/privacy" className="link">privacy notice</Link>.
                </label>
              </div>
              <FieldError field="acknowledged" error={errors.acknowledged} />
            </div>

            {isAvailable && (
              <TurnstileWidget
                key={widgetKey}
                siteKey={turnstileSiteKey}
                onToken={setToken}
                onUnavailable={onUnavailable}
              />
            )}

            <button type="submit" className="button w-full sm:w-auto" aria-disabled={state === 'sending'}>
              {state === 'sending' ? 'Sending…' : 'Send enquiry'}
            </button>
          </fieldset>
        </form>
      )}

      {/* Always on the page, so screen readers announce each change. */}
      <div ref={statusRef} tabIndex={-1} aria-live="polite" className="outline-none">
        {state === 'sending' && <p className="sr-only">Sending your enquiry</p>}
        {state === 'sent' && (
          <p className="rounded-card border-l-4 border-primary bg-surface p-6 text-lg font-semibold">
            {successMessage}
          </p>
        )}
        {formError && <p className="mt-5 font-semibold text-danger">{formError}</p>}
      </div>
    </>
  )
}

function Field({
  field,
  label,
  optional = false,
  error,
  children,
}: {
  field: EnquiryField
  label: string
  optional?: boolean
  error: string | undefined
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={`enquiry-${field}`} className="mb-1.5 block font-semibold">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children}
      <FieldError field={field} error={error} />
    </div>
  )
}

function FieldError({ field, error }: { field: string; error: string | undefined }) {
  if (!error) return null
  return (
    <p id={`enquiry-${field}-error`} className="mt-2 font-semibold text-danger">
      {error}
    </p>
  )
}
