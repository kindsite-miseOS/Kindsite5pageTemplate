/** The email sent to the business for each enquiry, using Resend's API. */
import { type AcceptedEnquiry, NETWORK_TIMEOUT_MS } from './enquiryHandler.ts'

export interface EmailSettings {
  alertTo: string
  alertFrom: string
  resendApiKey: string
}

export class EmailError extends Error {
  readonly code: string
  constructor(status: number) {
    super('The email provider did not accept the enquiry email')
    this.code = `EMAIL_HTTP_${status}`
  }
}

/**
 * Sends the enquiry. Throws unless the provider accepted it.
 *
 * `withAuditFooter` stamps the four acknowledgement fields into the email. It
 * is used when there is no database, so the inbox holds the only record.
 */
export async function sendEnquiryEmail(
  enquiry: AcceptedEnquiry,
  settings: EmailSettings,
  withAuditFooter: boolean,
  fetcher: typeof fetch,
): Promise<void> {
  const response = await fetcher('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${settings.resendApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: settings.alertFrom,
      to: [settings.alertTo],
      reply_to: enquiry.values.email,
      subject: `New website enquiry from ${enquiry.values.name}`,
      // Plain text only, so nothing a visitor types can become HTML.
      text: emailText(enquiry, withAuditFooter),
    }),
    signal: AbortSignal.timeout(NETWORK_TIMEOUT_MS),
  })
  if (!response.ok) throw new EmailError(response.status)
}

export function emailText(enquiry: AcceptedEnquiry, withAuditFooter: boolean): string {
  const { values, receivedAt, acknowledgement } = enquiry
  const received = new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Europe/London',
  }).format(receivedAt)

  return [
    'You have a new enquiry from your website.',
    '',
    `Received: ${received} (UK time)`,
    `Name: ${values.name}`,
    `Email: ${values.email}`,
    `Phone: ${values.phone || 'Not given'}`,
    `Service: ${values.service || 'Not given'}`,
    ...(values.town ? [`Town or postcode: ${values.town}`] : []),
    ...(values.preferredTime ? [`Preferred date or time: ${values.preferredTime}`] : []),
    '',
    'Message:',
    // Quoting each line stops a visitor's message from imitating the footer.
    ...values.message.split(/\r\n|\r|\n/).map((line) => `> ${line}`),
    '',
    'Reply to this email to answer the enquiry.',
    ...(withAuditFooter
      ? [
          '',
          '------------------------------------------------------------',
          'PRIVACY NOTICE RECORD (added by the website, not the visitor)',
          'Please keep this email for as long as your privacy notice says',
          'you keep enquiries. It is the only copy.',
          '',
          ...Object.entries(acknowledgement).map(([field, value]) => `${field}: ${value}`),
          '------------------------------------------------------------',
        ]
      : []),
  ].join('\n')
}
