import { siteConfig } from '../config/siteConfig.ts'

/** Fixed colours on purpose: it must stand out whatever the brand palette is. */
export function DemoBanner() {
  if (!siteConfig.isDemo) return null
  return (
    <aside
      aria-label="Demo notice"
      className="sticky top-0 z-40 border-b-2 border-black bg-[#ffd60a] px-4 py-2 text-center text-sm leading-snug font-bold text-black sm:text-base"
    >
      {siteConfig.demoBannerText}
    </aside>
  )
}
