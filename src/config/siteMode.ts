/**
 * The one place that decides what each mode switches on. Use these helpers
 * instead of checking siteMode or contactMode anywhere else.
 *
 *   siteMode     contactMode     form   /admin   enquiries go to
 *   database     (ignored)       yes    yes      the client's Supabase project
 *   static       email-form      yes    404      the client's email inbox only
 *   static       direct-only     no     404      nowhere: call, WhatsApp or email
 *
 * App.tsx and env.ts use the build-time constant __DATABASE_MODE__ instead of
 * isDatabaseMode. It has the same value, but lets the bundler remove code.
 */
import { siteConfig } from './siteConfig.ts'

export const isDatabaseMode = siteConfig.siteMode === 'database'

export const isEmailFormMode = siteConfig.siteMode === 'static' && siteConfig.contactMode === 'email-form'

export const showsEnquiryForm = isDatabaseMode || isEmailFormMode

export const showsAdmin = isDatabaseMode
