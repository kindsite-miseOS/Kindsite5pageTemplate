/**
 * Everything /admin asks of Supabase. The browser only ever holds the public
 * key; the database's Row Level Security decides what the user may see.
 */
import { getSupabase } from '../lib/supabaseClient.ts'
import type { Enquiry, Status } from './enquiries.ts'

const PAGE_SIZE = 1000
const COLUMNS =
  'id, created_at, name, email, phone, service, message, town, preferred_time, privacy_notice_acknowledged, privacy_notice_acknowledged_at, privacy_notice_version, tickbox_wording, status, admin_note'

export async function checkIsAdmin(): Promise<boolean> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('is_admin')
  if (error) throw error
  return data === true
}

/** Newest first. Supabase returns at most 1,000 rows at a time, so keep asking. */
export async function fetchEnquiries(): Promise<Enquiry[]> {
  const supabase = await getSupabase()
  const all: Enquiry[] = []
  for (;;) {
    const { data, error } = await supabase
      .from('enquiries')
      .select(COLUMNS)
      .order('created_at', { ascending: false })
      .order('id')
      .range(all.length, all.length + PAGE_SIZE - 1)
    if (error) throw error
    all.push(...(data as Enquiry[]))
    if (data.length < PAGE_SIZE) return all
  }
}

export async function updateEnquiry(
  id: string,
  changes: { status: Status } | { admin_note: string | null },
): Promise<void> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.from('enquiries').update(changes).eq('id', id).select('id')
  if (error) throw error
  // RLS hides rows rather than raising an error, so check something changed.
  if (data.length !== 1) throw new Error('The enquiry was not updated')
}
