/// <reference types="vite/client" />

/** True when siteMode is 'database'. Set at build time by build/kindsitePlugin.ts. */
declare const __DATABASE_MODE__: boolean

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_TURNSTILE_SITE_KEY?: string
  readonly VITE_EMAIL_FORM_ENDPOINT?: string
}
