import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { updateEnquiry } from './api.ts'
import { type Enquiry, formatDateTime, NOTE_LIMIT, type Status, STATUS_LABELS, STATUSES } from './enquiries.ts'

interface Props {
  enquiry: Enquiry
  onBack: () => void
  onChange: (changes: Partial<Enquiry>) => void
}

export function EnquiryDetail({ enquiry, onBack, onChange }: Props) {
  const [note, setNote] = useState(enquiry.admin_note ?? '')
  const [message, setMessage] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  const save = async (changes: { status: Status } | { admin_note: string | null }, done: string) => {
    setMessage('Saving…')
    try {
      await updateEnquiry(enquiry.id, changes)
      onChange(changes)
      setMessage(done)
    } catch {
      setMessage('That change was not saved. Please try again.')
    }
  }

  const saveNote = (event: FormEvent) => {
    event.preventDefault()
    void save({ admin_note: note.trim() || null }, 'Note saved.')
  }

  return (
    <>
      <button type="button" className="link" onClick={onBack}>
        Back to all enquiries
      </button>
      <h1 ref={headingRef} tabIndex={-1} className="mt-4 text-3xl break-words outline-none">
        {enquiry.name}
      </h1>
      <p className="mt-1 text-muted">Received {formatDateTime(enquiry.created_at)}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6 rounded-card bg-canvas p-6">
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[11rem_1fr]">
            <Row label="Email">
              <a href={`mailto:${enquiry.email}`} className="link">
                {enquiry.email}
              </a>
            </Row>
            {enquiry.phone && (
              <Row label="Phone">
                <a href={`tel:${enquiry.phone.replace(/[^\d+]/g, '')}`} className="link">
                  {enquiry.phone}
                </a>
              </Row>
            )}
            {enquiry.service && <Row label="Service">{enquiry.service}</Row>}
            {enquiry.town && <Row label="Town or postcode">{enquiry.town}</Row>}
            {enquiry.preferred_time && <Row label="Preferred date or time">{enquiry.preferred_time}</Row>}
          </dl>
          <div>
            <h2 className="text-xl">Message</h2>
            <p className="mt-2 break-words whitespace-pre-wrap">{enquiry.message}</p>
          </div>
          <div className="border-t border-line pt-6">
            <h2 className="text-xl">Privacy notice record</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-[11rem_1fr]">
              <Row label="Acknowledged">{enquiry.privacy_notice_acknowledged ? 'Yes' : 'No'}</Row>
              <Row label="Time">{formatDateTime(enquiry.privacy_notice_acknowledged_at)}</Row>
              <Row label="Notice version">{enquiry.privacy_notice_version}</Row>
              <Row label="Wording shown">{enquiry.tickbox_wording}</Row>
            </dl>
          </div>
        </div>

        <div className="space-y-6 self-start rounded-card bg-canvas p-6">
          <div>
            <label htmlFor="enquiry-status" className="mb-1.5 block font-semibold">
              Status
            </label>
            <select
              id="enquiry-status"
              className="field"
              value={enquiry.status}
              onChange={(event) => void save({ status: event.target.value as Status }, 'Status saved.')}
            >
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <form onSubmit={saveNote}>
            <label htmlFor="enquiry-note" className="mb-1.5 block font-semibold">
              Internal note
            </label>
            <textarea
              id="enquiry-note"
              className="field"
              rows={5}
              maxLength={NOTE_LIMIT}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
            <p className="mt-1.5 text-sm text-muted">Only you can see this. Up to {NOTE_LIMIT} characters.</p>
            <button type="submit" className="button mt-3">
              Save note
            </button>
          </form>
          <p role="status" className="min-h-6 font-semibold">
            {message}
          </p>
        </div>
      </div>
    </>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="font-semibold">{label}</dt>
      <dd className="break-words">{children}</dd>
    </>
  )
}
