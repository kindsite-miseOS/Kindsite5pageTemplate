/** Loads Cloudflare's script on demand, so only the enquiry form page fetches it. */

interface TurnstileOptions {
  sitekey: string
  action: string
  size: 'flexible'
  theme: 'light'
  language: string
  callback: (token: string) => void
  'expired-callback': () => void
  'timeout-callback': () => void
  'error-callback': () => void
}

interface Turnstile {
  render: (container: HTMLElement, options: TurnstileOptions) => string | undefined
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

let loading: Promise<Turnstile> | null = null

export function loadTurnstile(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    const fail = () => {
      loading = null
      script.remove()
      reject(new Error('Turnstile could not be loaded'))
    }
    script.addEventListener('load', () => (window.turnstile ? resolve(window.turnstile) : fail()))
    script.addEventListener('error', fail)
    document.head.append(script)
  })
  return loading
}
