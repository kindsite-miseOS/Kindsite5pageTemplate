import { useEffect, useRef } from 'react'
import { TURNSTILE_ACTION } from '../../supabase/functions/_shared/enquiryRules.ts'
import { loadTurnstile } from '../lib/turnstile.ts'

interface Props {
  siteKey: string
  /** Called with a token when the check passes, or null when it expires or fails. */
  onToken: (token: string | null) => void
  /** Called if Cloudflare's script cannot be loaded, for example when blocked. */
  onUnavailable: () => void
}

/** Cloudflare Turnstile. Give it a new `key` to get a fresh, unused token. */
export function TurnstileWidget({ siteKey, onToken, onUnavailable }: Props) {
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let widgetId: string | undefined
    let isCancelled = false

    loadTurnstile()
      .then((turnstile) => {
        if (isCancelled || !container.current) return
        widgetId = turnstile.render(container.current, {
          sitekey: siteKey,
          action: TURNSTILE_ACTION,
          size: 'flexible',
          theme: 'light',
          language: 'en-GB',
          callback: (token) => onToken(token),
          'expired-callback': () => onToken(null),
          'timeout-callback': () => onToken(null),
          'error-callback': () => onToken(null),
        })
      })
      .catch(() => {
        if (!isCancelled) onUnavailable()
      })

    return () => {
      isCancelled = true
      if (widgetId) window.turnstile?.remove(widgetId)
    }
  }, [siteKey, onToken, onUnavailable])

  return <div ref={container} className="min-h-[65px]" />
}
