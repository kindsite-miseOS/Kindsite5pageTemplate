import { type FormEvent, type ReactNode, useCallback, useEffect, useState } from 'react'
import { siteConfig } from '../config/siteConfig.ts'
import { getSupabase, isSupabaseConfigured } from '../lib/supabaseClient.ts'
import { checkIsAdmin, fetchEnquiries } from './api.ts'
import type { Enquiry } from './enquiries.ts'
import { EnquiryList } from './EnquiryList.tsx'

type View = 'checking' | 'signed-out' | 'signed-in' | 'not-set-up' | 'problem'

const NO_ACCESS = "This account doesn't have access."

/** Signs out on this device only. */
const signOut = async () => (await getSupabase()).auth.signOut({ scope: 'local' })

/**
 * The client's enquiry view. There is no sign-up here on purpose: Kindsite
 * creates each login. Nothing on the public site links to this page.
 */
export default function AdminPage() {
  const [view, setView] = useState<View>(isSupabaseConfigured ? 'checking' : 'not-set-up')
  const [notice, setNotice] = useState('')
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])

  /** Checks access before loading anything, and signs out anyone without it. */
  const openEnquiries = useCallback(async () => {
    try {
      if (!(await checkIsAdmin())) {
        await signOut()
        setNotice(NO_ACCESS)
        setView('signed-out')
        return
      }
      setEnquiries(await fetchEnquiries())
      setNotice('')
      setView('signed-in')
    } catch {
      setView('problem')
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    let isCancelled = false
    let unsubscribe: (() => void) | undefined

    const start = async () => {
      const { auth } = await getSupabase()
      if (isCancelled) return
      const { data: listener } = auth.onAuthStateChange((event) => {
        if (event !== 'SIGNED_OUT') return
        setEnquiries([])
        setView('signed-out')
      })
      unsubscribe = () => listener.subscription.unsubscribe()
      const { data } = await auth.getSession()
      if (isCancelled) return
      if (data.session) await openEnquiries()
      else setView('signed-out')
    }
    start().catch(() => setView('problem'))

    return () => {
      isCancelled = true
      unsubscribe?.()
    }
  }, [openEnquiries])

  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-line bg-canvas">
        <div className="wrap flex flex-wrap items-center justify-between gap-4 py-4">
          <p className="font-bold">{siteConfig.businessName}</p>
          {view === 'signed-in' && (
            <button
              type="button"
              className="button button-outline min-h-11"
              onClick={() => void signOut()}
            >
              Sign out
            </button>
          )}
        </div>
      </header>
      <main className="wrap py-10">
        {view === 'checking' && <p role="status">Loading…</p>}
        {view === 'not-set-up' && (
          <Problem heading="This page is not set up yet">
            The database settings (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are missing from this website. Please
            contact Kindsite.
          </Problem>
        )}
        {view === 'problem' && (
          <Problem heading="Enquiries are not available">
            We could not load your enquiries. Check your internet connection, then refresh the page.
          </Problem>
        )}
        {view === 'signed-out' && <SignInForm notice={notice} setNotice={setNotice} onSignedIn={openEnquiries} />}
        {view === 'signed-in' && <EnquiryList enquiries={enquiries} setEnquiries={setEnquiries} />}
      </main>
    </div>
  )
}

function Problem({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div role="alert">
      <h1 className="text-3xl">{heading}</h1>
      <p className="mt-3 max-w-prose">{children}</p>
    </div>
  )
}

function SignInForm({
  notice,
  setNotice,
  onSignedIn,
}: {
  notice: string
  setNotice: (notice: string) => void
  onSignedIn: () => Promise<void>
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isBusy, setIsBusy] = useState(false)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (isBusy) return
    setIsBusy(true)
    setNotice('')
    const { auth } = await getSupabase()
    const { error } = await auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      setNotice(
        error.code === 'invalid_credentials'
          ? 'That email and password do not match. Please try again.'
          : 'We could not sign you in. Please wait a moment and try again.',
      )
    } else {
      await onSignedIn()
    }
    setPassword('')
    setIsBusy(false)
  }

  return (
    <div className="mx-auto max-w-md rounded-card bg-canvas p-6 sm:p-8">
      <h1 className="text-3xl">Sign in</h1>
      <p className="mt-2 text-muted">See and manage the enquiries sent through your website.</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        <div>
          <label htmlFor="admin-email" className="mb-1.5 block font-semibold">
            Email
          </label>
          <input
            id="admin-email"
            type="email"
            autoComplete="username"
            className="field"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="admin-password" className="mb-1.5 block font-semibold">
            Password
          </label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            className="field"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>
        <div aria-live="assertive">{notice && <p className="font-semibold text-danger">{notice}</p>}</div>
        <button type="submit" className="button w-full" aria-disabled={isBusy}>
          {isBusy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
