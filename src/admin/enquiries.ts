/** The shape of an enquiry, and searching and filtering in the browser. */

export const STATUS_LABELS = {
  new: 'New',
  contacted: 'Contacted',
  quoted: 'Quoted',
  archived: 'Archived',
} as const

export type Status = keyof typeof STATUS_LABELS
export const STATUSES = Object.keys(STATUS_LABELS) as Status[]

export const NOTE_LIMIT = 1000

export interface Enquiry {
  id: string
  created_at: string
  name: string
  email: string
  phone: string | null
  service: string | null
  message: string
  town: string | null
  preferred_time: string | null
  privacy_notice_acknowledged: boolean
  privacy_notice_acknowledged_at: string
  privacy_notice_version: string
  tickbox_wording: string
  status: Status
  admin_note: string | null
}

export function filterEnquiries(enquiries: Enquiry[], search: string, status: Status | 'all'): Enquiry[] {
  const term = search.trim().toLowerCase()
  return enquiries.filter(
    (enquiry) =>
      (status === 'all' || enquiry.status === status) &&
      (!term || [enquiry.name, enquiry.email, enquiry.message].some((text) => text.toLowerCase().includes(term))),
  )
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/London',
  }).format(new Date(iso))
}
