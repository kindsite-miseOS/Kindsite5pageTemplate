/**
 * Works out the <head> content for each route. The build writes these tags into
 * a separate HTML file per route, so search engines and social networks see
 * them without running JavaScript. The browser reuses the same function when a
 * visitor moves between pages.
 */
import { siteConfig } from '../config/siteConfig.ts'
import { showsAdmin } from '../config/siteMode.ts'
import { addressLines } from './site.ts'

export interface HeadTag {
  tag: 'meta' | 'link' | 'script'
  attrs: Record<string, string>
  content?: string
}

export interface Head {
  title: string
  tags: HeadTag[]
}

export const absoluteUrl = (path: string) => `${siteConfig.siteUrl}${path}`

const NOINDEX: HeadTag = { tag: 'meta', attrs: { name: 'robots', content: 'noindex, nofollow' } }

export function getHead(pathname: string): Head {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname

  if (path === '/admin' && showsAdmin) return { title: `Enquiries | ${siteConfig.businessName}`, tags: [NOINDEX] }
  if (path === '/privacy') {
    return publicHead(
      path,
      `Privacy notice | ${siteConfig.businessName}`,
      `How ${siteConfig.businessName} uses and looks after your details when you get in touch.`,
    )
  }
  const page = siteConfig.pages.find((candidate) => candidate.slug === path)
  if (page) return publicHead(path, page.seoTitle, page.seoDescription, true)
  return { title: `Page not found | ${siteConfig.businessName}`, tags: [NOINDEX] }
}

function publicHead(path: string, title: string, description: string, withSchema = false): Head {
  const url = absoluteUrl(path)
  const { shareImage } = siteConfig.brand
  const property = (name: string, content: string): HeadTag => ({
    tag: 'meta',
    attrs: { property: name, content },
  })
  const named = (name: string, content: string): HeadTag => ({ tag: 'meta', attrs: { name, content } })

  return {
    title,
    tags: [
      named('description', description),
      { tag: 'link', attrs: { rel: 'canonical', href: url } },
      property('og:type', 'website'),
      property('og:locale', 'en_GB'),
      property('og:site_name', siteConfig.businessName),
      property('og:title', title),
      property('og:description', description),
      property('og:url', url),
      property('og:image', absoluteUrl(shareImage.src)),
      property('og:image:alt', shareImage.alt),
      named('twitter:card', 'summary_large_image'),
      named('twitter:title', title),
      named('twitter:description', description),
      named('twitter:image', absoluteUrl(shareImage.src)),
      named('twitter:image:alt', shareImage.alt),
      ...(withSchema
        ? [
            {
              tag: 'script' as const,
              attrs: { type: 'application/ld+json' },
              // "<" is escaped so no config text can close the script tag early.
              content: JSON.stringify(localBusinessSchema()).replace(/</g, '\\u003c'),
            },
          ]
        : []),
    ],
  }
}

export function localBusinessSchema(): Record<string, unknown> {
  const { address } = siteConfig
  return {
    '@context': 'https://schema.org',
    '@type': siteConfig.schemaType,
    '@id': `${siteConfig.siteUrl}/#business`,
    name: siteConfig.businessName,
    description: siteConfig.summary,
    url: `${siteConfig.siteUrl}/`,
    logo: absoluteUrl(siteConfig.brand.logo.src),
    image: absoluteUrl(siteConfig.brand.shareImage.src),
    telephone: siteConfig.phoneE164,
    email: siteConfig.displayEmail,
    areaServed: siteConfig.areasCovered,
    // Only published when the client wants their address on the site.
    ...(siteConfig.showAddress && addressLines.length > 0
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: address.lines.join(', '),
            addressLocality: address.town,
            addressRegion: address.county,
            postalCode: address.postcode,
            addressCountry: 'GB',
          },
        }
      : {}),
    openingHoursSpecification: siteConfig.openingHours.flatMap((hours) =>
      'closed' in hours
        ? []
        : [
            {
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: `https://schema.org/${hours.day}`,
              opens: hours.opens,
              closes: hours.closes,
            },
          ],
    ),
    ...(siteConfig.socialLinks.length > 0
      ? { sameAs: siteConfig.socialLinks.map((link) => link.url) }
      : {}),
  }
}

/** Updates the live document when the visitor moves to another page. */
export function applyHead(pathname: string): void {
  const { title, tags } = getHead(pathname)
  document.title = title
  document.head.querySelectorAll('[data-head]').forEach((element) => element.remove())
  for (const { tag, attrs, content } of tags) {
    const element = document.createElement(tag)
    element.setAttribute('data-head', '')
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value)
    if (content) element.textContent = content
    document.head.append(element)
  }
}
