/** Small read-only helpers over siteConfig, shared by the pages and the build. */
import { siteConfig } from '../config/siteConfig.ts'
import type { OpeningHours, PageKey, SitePage } from '../config/types.ts'

type PageOf<K extends PageKey> = Extract<SitePage, { key: K }>

export function pagesOf<K extends PageKey>(key: K): PageOf<K>[] {
  return siteConfig.pages.filter((page): page is PageOf<K> => page.key === key)
}

/** Home and Contact always exist exactly once: the build checks it. */
export const contactPage = pagesOf('contact')[0]!

export const telHref = `tel:${siteConfig.phoneE164}`

export const whatsappHref =
  siteConfig.features.whatsappButton && siteConfig.whatsappNumber
    ? `https://wa.me/${siteConfig.whatsappNumber}`
    : null

export const mapEnabled = siteConfig.features.map && contactPage.sections.map

export const addressLines = [
  ...siteConfig.address.lines,
  siteConfig.address.town,
  siteConfig.address.county,
  siteConfig.address.postcode,
].filter(Boolean)

/** "08:00" becomes "8am"; "17:30" becomes "5.30pm". */
export function formatTime(time: string): string {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  const suffix = hours < 12 ? 'am' : 'pm'
  const hour = hours % 12 || 12
  return minutes ? `${hour}.${String(minutes).padStart(2, '0')}${suffix}` : `${hour}${suffix}`
}

export function formatHours(hours: OpeningHours): string {
  return 'closed' in hours ? 'Closed' : `${formatTime(hours.opens)} to ${formatTime(hours.closes)}`
}
