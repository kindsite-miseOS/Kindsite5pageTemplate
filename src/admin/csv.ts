import { type Enquiry, STATUS_LABELS } from './enquiries.ts'

/**
 * Finds text a spreadsheet could run as a formula: one of = + - @, a tab or a
 * carriage return, at the start or after any invisible characters or spaces.
 * Some programs ignore characters such as U+200B, so they cannot be allowed to
 * hide the symbol that follows. The classes are format, control and separator.
 */
const FORMULA_START = /^[\p{Cf}\p{Cc}\p{Z}\s]*[=+\-@\t\r]/u

/**
 * Makes one safe CSV cell. A single quote in front of the original text stops a
 * spreadsheet treating it as a formula. Nothing else about the text changes.
 */
export function csvCell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

const COLUMNS: [heading: string, value: (enquiry: Enquiry) => string | null][] = [
  ['Received (UTC)', (enquiry) => enquiry.created_at],
  ['Name', (enquiry) => enquiry.name],
  ['Email', (enquiry) => enquiry.email],
  ['Phone', (enquiry) => enquiry.phone],
  ['Service', (enquiry) => enquiry.service],
  ['Message', (enquiry) => enquiry.message],
  ['Town or postcode', (enquiry) => enquiry.town],
  ['Preferred date or time', (enquiry) => enquiry.preferred_time],
  ['Status', (enquiry) => STATUS_LABELS[enquiry.status]],
  ['Internal note', (enquiry) => enquiry.admin_note],
  ['Privacy notice acknowledged', (enquiry) => (enquiry.privacy_notice_acknowledged ? 'Yes' : 'No')],
  ['Acknowledged at (UTC)', (enquiry) => enquiry.privacy_notice_acknowledged_at],
  ['Privacy notice version', (enquiry) => enquiry.privacy_notice_version],
  ['Tickbox wording', (enquiry) => enquiry.tickbox_wording],
]

/** Starts with a UTF-8 byte order mark so Excel reads accents and £ correctly. */
export function enquiriesToCsv(enquiries: Enquiry[]): string {
  const rows = [
    COLUMNS.map(([heading]) => csvCell(heading)),
    ...enquiries.map((enquiry) => COLUMNS.map(([, value]) => csvCell(value(enquiry) ?? ''))),
  ]
  return `\uFEFF${rows.map((row) => row.join(',')).join('\r\n')}\r\n`
}

export function downloadCsv(enquiries: Enquiry[]): void {
  const url = URL.createObjectURL(new Blob([enquiriesToCsv(enquiries)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `enquiries-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  // Give the browser time to start the download before freeing the memory.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
