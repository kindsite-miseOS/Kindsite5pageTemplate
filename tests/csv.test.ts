import { expect, it } from 'vitest'
import { csvCell, enquiriesToCsv } from '../src/admin/csv.ts'
import { type Enquiry, filterEnquiries } from '../src/admin/enquiries.ts'

const enquiry: Enquiry = {
  id: '1',
  created_at: '2026-01-02T03:04:05Z',
  name: '=HYPERLINK("https://bad.example","Click")',
  email: 'a@example.co.uk',
  phone: '+44 1234 567890',
  service: null,
  message: 'Line one\nLine "two", £5',
  town: null,
  preferred_time: null,
  privacy_notice_acknowledged: true,
  privacy_notice_acknowledged_at: '2026-01-02T03:04:05Z',
  privacy_notice_version: 'demo-1',
  tickbox_wording: 'I have read our privacy notice.',
  status: 'new',
  admin_note: null,
}

it.each(['=1+1', '+1', '-1', '@SUM(A1)', '\t=1', '\r=1'])('stops %j running as a formula', (value) => {
  expect(csvCell(value)).toBe(`"'${value}"`)
})

it('leaves ordinary text alone and escapes quotes', () => {
  expect(csvCell('5 - 1 = 4')).toBe('"5 - 1 = 4"')
  expect(csvCell('say "hi"')).toBe('"say ""hi"""')
})

it('writes a byte order mark, quoted cells and Windows line ends', () => {
  const csv = enquiriesToCsv([enquiry])
  expect(csv.startsWith('\uFEFF"Received (UTC)",')).toBe(true)
  expect(csv).toContain(`"'=HYPERLINK(""https://bad.example"",""Click"")"`)
  expect(csv).toContain(`"'+44 1234 567890"`)
  expect(csv).toContain('"Line one\nLine ""two"", £5"')
  expect(csv.split('\r\n')).toHaveLength(3)
})

it('searches name, email and message, and filters by status', () => {
  const other = { ...enquiry, id: '2', name: 'Sam', message: 'Boiler', status: 'quoted' as const }
  const ids = (search: string, status: 'all' | 'quoted') =>
    filterEnquiries([enquiry, other], search, status).map((item) => item.id)
  expect(ids('BOILER ', 'all')).toEqual(['2'])
  expect(ids('a@example', 'all')).toEqual(['1', '2'])
  expect(ids('', 'quoted')).toEqual(['2'])
})
