import { siteConfig } from '../config/siteConfig.ts'
import { telHref, whatsappHref } from '../lib/site.ts'
import { MessageIcon, PhoneIcon } from './Icons.tsx'

/** Fixed to the bottom of the screen on mobiles only. */
export function StickyCallBar() {
  if (!siteConfig.features.stickyTapToCall) return null
  return (
    <aside
      aria-label="Quick contact"
      className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-canvas p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <a href={telHref} className="button grow">
        <PhoneIcon />
        Call us
      </a>
      {whatsappHref && (
        <a href={whatsappHref} className="button button-outline grow">
          <MessageIcon />
          WhatsApp
        </a>
      )}
    </aside>
  )
}
