/**
 * The only place a Supabase client is made. The library is downloaded on first
 * use, and only when the database is switched on and set up. Static sites never
 * load it. Only the lazy-loaded /admin code calls this.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { isDatabaseMode } from '../config/siteMode.ts'
import { supabaseSettings } from './env.ts'

export const isSupabaseConfigured = Boolean(isDatabaseMode && supabaseSettings.url && supabaseSettings.anonKey)

let client: Promise<SupabaseClient> | null = null

export function getSupabase(): Promise<SupabaseClient> {
  if (!isSupabaseConfigured) return Promise.reject(new Error('Supabase is not set up for this site'))
  // Supabase Auth keeps its session in localStorage. Nothing else on the site
  // stores anything on the visitor's device.
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(supabaseSettings.url, supabaseSettings.anonKey, { auth: { detectSessionInUrl: false } }),
  )
  return client
}
