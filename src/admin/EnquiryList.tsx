import { useMemo, useState } from 'react'
import { downloadCsv } from './csv.ts'
import { type Enquiry, filterEnquiries, formatDateTime, type Status, STATUS_LABELS, STATUSES } from './enquiries.ts'
import { EnquiryDetail } from './EnquiryDetail.tsx'

interface Props {
  enquiries: Enquiry[]
  setEnquiries: (update: (current: Enquiry[]) => Enquiry[]) => void
}

export function EnquiryList({ enquiries, setEnquiries }: Props) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<Status | 'all'>('all')
  const [openId, setOpenId] = useState<string | null>(null)
  const shown = useMemo(() => filterEnquiries(enquiries, search, status), [enquiries, search, status])
  const open = enquiries.find((enquiry) => enquiry.id === openId)

  if (open) {
    return (
      <EnquiryDetail
        key={open.id}
        enquiry={open}
        onBack={() => setOpenId(null)}
        onChange={(changes) =>
          setEnquiries((current) => current.map((item) => (item.id === open.id ? { ...item, ...changes } : item)))
        }
      />
    )
  }

  return (
    <>
      <h1 className="text-3xl">Enquiries</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
        <div>
          <label htmlFor="admin-search" className="mb-1.5 block font-semibold">
            Search name, email or message
          </label>
          <input
            id="admin-search"
            type="search"
            className="field"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="admin-status" className="mb-1.5 block font-semibold">
            Status
          </label>
          <select
            id="admin-status"
            className="field"
            value={status}
            onChange={(event) => setStatus(event.target.value as Status | 'all')}
          >
            <option value="all">All</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <button type="button" className="button" disabled={shown.length === 0} onClick={() => downloadCsv(shown)}>
          Export CSV
        </button>
      </div>

      <p role="status" className="mt-6 mb-3 text-muted">
        {shown.length} {shown.length === 1 ? 'enquiry' : 'enquiries'}
        {shown.length !== enquiries.length && ` of ${enquiries.length}`}
      </p>

      {shown.length === 0 ? (
        <p className="rounded-card bg-canvas p-6">
          {enquiries.length === 0
            ? 'No enquiries yet. New ones will appear here as soon as they are sent.'
            : 'Nothing matches. Try a different search or status.'}
        </p>
      ) : (
        <ul className="overflow-hidden rounded-card bg-canvas">
          {shown.map((enquiry) => (
            <li key={enquiry.id} className="border-b border-line last:border-0">
              <button
                type="button"
                onClick={() => setOpenId(enquiry.id)}
                className="grid w-full gap-x-6 gap-y-1 p-4 text-left hover:bg-surface focus-visible:-outline-offset-4 md:grid-cols-[10rem_minmax(0,1.2fr)_minmax(0,2fr)_6rem]"
              >
                <span className="text-sm text-muted">{formatDateTime(enquiry.created_at)}</span>
                <span className="min-w-0">
                  <span className="block font-semibold break-words">{enquiry.name}</span>
                  <span className="block text-sm break-words">{enquiry.email}</span>
                  {enquiry.phone && <span className="block text-sm">{enquiry.phone}</span>}
                </span>
                <span className="min-w-0">
                  {enquiry.service && <span className="block text-sm font-semibold">{enquiry.service}</span>}
                  <span className="line-clamp-2 text-sm break-words text-muted">{enquiry.message}</span>
                </span>
                <span className={enquiry.status === 'new' ? 'font-bold text-accent' : ''}>
                  <span className="sr-only">Status: </span>
                  {STATUS_LABELS[enquiry.status]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
