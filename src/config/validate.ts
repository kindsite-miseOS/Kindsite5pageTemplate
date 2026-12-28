/**
 * Checks siteConfig.ts at build time. Returns a list of plain-English problems;
 * an empty list means the config is good to go. Runs in Node only and is never
 * shipped to the browser.
 */
import { contrastRatio } from '../lib/contrast.ts'
import type { SiteConfig, SiteImage } from './types.ts'

const RESERVED_SLUGS = ['/privacy', '/admin', '/404', '/index', '/images', '/assets']
const WCAG_AA = 4.5
const BUSINESS_TYPES = ['limited-company', 'sole-trader', 'partnership']

type ColourName = keyof SiteConfig['brand']['colours']
const CONTRAST_PAIRS: [text: ColourName, on: ColourName][] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['mutedText', 'background'],
  ['mutedText', 'surface'],
  ['primary', 'background'],
  ['primary', 'surface'],
  ['accent', 'background'],
  ['accent', 'surface'],
  ['buttonText', 'primary'],
  ['buttonText', 'secondary'],
]

/** `fileExists` is given a path such as "/images/logo.svg", relative to public/. */
export function validateSiteConfig(
  config: SiteConfig,
  fileExists: (publicPath: string) => boolean,
): string[] {
  const problems: string[] = []
  const check = (ok: boolean, problem: string) => {
    if (!ok) problems.push(problem)
  }

  // Mode
  const isKnownMode =
    ['static', 'database'].includes(config.siteMode) && ['direct-only', 'email-form'].includes(config.contactMode)
  check(
    ['static', 'database'].includes(config.siteMode),
    `siteMode is "${config.siteMode}". It must be 'static' or 'database'.`,
  )
  check(
    ['direct-only', 'email-form'].includes(config.contactMode),
    `contactMode is "${config.contactMode}". It must be 'direct-only' or 'email-form'.`,
  )
  const hasForm = config.siteMode === 'database' || config.contactMode === 'email-form'
  const contact = config.pages.find((page) => page.key === 'contact')
  check(
    !isKnownMode || !hasForm || !contact || contact.sections.form,
    "The contact page form is switched off, but this mode needs it. For a site with no form, use siteMode 'static' with contactMode 'direct-only'.",
  )

  // Pages
  check(config.pages.length === 5, `There must be exactly 5 pages, but there are ${config.pages.length}.`)
  for (const key of ['home', 'contact'] as const) {
    const count = config.pages.filter((page) => page.key === key).length
    check(count === 1, `There must be exactly one '${key}' page, but there are ${count}.`)
  }
  const slugs = new Set<string>()
  for (const page of config.pages) {
    const where = `Page "${page.navLabel || page.slug}"`
    if (page.key === 'home') check(page.slug === '/', `${where}: the home page slug must be "/".`)
    else {
      check(
        /^\/[a-z0-9]+(-[a-z0-9]+)*$/.test(page.slug),
        `${where}: slug "${page.slug}" must be a slash then lower-case letters, numbers and hyphens.`,
      )
    }
    check(!RESERVED_SLUGS.includes(page.slug), `${where}: slug "${page.slug}" is reserved.`)
    check(!slugs.has(page.slug), `${where}: slug "${page.slug}" is used twice.`)
    slugs.add(page.slug)
    for (const field of ['title', 'navLabel', 'seoTitle', 'seoDescription'] as const) {
      check(page[field].trim() !== '', `${where}: ${field} is empty.`)
    }
  }

  // Images
  const checkImage = (where: string, image: SiteImage) => {
    check(image.alt.trim() !== '', `${where}: the image ${image.src} has no alt text.`)
    check(fileExists(image.src), `${where}: the image public${image.src} does not exist.`)
  }
  checkImage('Logo', config.brand.logo)
  checkImage('Share image', config.brand.shareImage)
  check(
    /\.(png|jpe?g)$/i.test(config.brand.shareImage.src),
    'Share image: use a PNG or JPG. Social networks do not show SVG or WebP reliably.',
  )
  check(fileExists(config.brand.favicon), `Favicon: public${config.brand.favicon} does not exist.`)
  for (const page of config.pages) {
    const where = `Page "${page.navLabel}"`
    if (page.key === 'home') checkImage(where, page.heroImage)
    if (page.key === 'about') page.photos.forEach((photo) => checkImage(where, photo))
    if (page.key === 'gallery') {
      for (const item of page.items) {
        checkImage(where, { src: item.image, alt: item.alt })
        if (item.beforeImage) checkImage(where, { src: item.beforeImage, alt: item.beforeAlt ?? '' })
      }
    }
  }

  // Home sections are filled from the other pages, so the source must exist.
  const home = config.pages.find((page) => page.key === 'home')
  if (home) {
    const has = {
      services: config.pages.some((page) => page.key === 'services' && page.services.length > 0),
      photos: config.pages.some((page) => page.key === 'gallery' && page.items.length > 0),
      reviews: config.pages.some((page) => page.key === 'gallery' && page.reviews.length > 0),
      accreditations: config.pages.some((page) => page.key === 'about' && page.credentials.length > 0),
      areas: config.areasCovered.length > 0,
    }
    for (const [section, available] of Object.entries(has)) {
      check(
        !home.sections[section as keyof typeof has] || available,
        `Home: the "${section}" section is switched on, but no page has any content for it.`,
      )
    }
  }

  // Colours
  for (const [name, value] of Object.entries(config.brand.colours)) {
    check(/^#[0-9a-f]{6}$/i.test(value), `Colour "${name}" must be a six-digit hex code, not "${value}".`)
  }
  if (Object.values(config.brand.colours).every((value) => /^#[0-9a-f]{6}$/i.test(value))) {
    for (const [text, on] of CONTRAST_PAIRS) {
      const ratio = contrastRatio(config.brand.colours[text], config.brand.colours[on])
      check(
        ratio >= WCAG_AA,
        `Colour contrast: "${text}" on "${on}" is ${ratio.toFixed(2)}:1. WCAG AA needs at least ${WCAG_AA}:1.`,
      )
    }
  }

  // Contact details and links
  check(/^https:\/\/[^/\s]+$/.test(config.siteUrl), 'siteUrl must start with https:// and have no path or final slash.')
  check(/^\+[1-9]\d{7,14}$/.test(config.phoneE164), 'phoneE164 must look like +441234567890.')
  check(
    config.whatsappNumber === '' || /^[1-9]\d{7,14}$/.test(config.whatsappNumber),
    'whatsappNumber must be empty or look like 441234567890, with no "+" or spaces.',
  )
  for (const link of config.socialLinks) {
    check(/^https:\/\//.test(link.url), `Social link "${link.label}" must start with https://.`)
  }
  for (const hours of config.openingHours) {
    if ('closed' in hours) continue
    const valid = [hours.opens, hours.closes].every((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    check(valid, `Opening hours for ${hours.day} must use 24-hour times such as 08:00.`)
  }
  check(
    !config.features.map || /^https:\/\//.test(config.map.embedUrl),
    'The map is switched on, but map.embedUrl does not start with https://.',
  )

  // Form and privacy notice
  check(
    new Set(config.form.optionalTextFields).size === config.form.optionalTextFields.length,
    'form.optionalTextFields lists the same field twice.',
  )
  for (const field of ['legalName', 'version', 'lastUpdated'] as const) {
    check(config.privacy[field].trim() !== '', `privacy.${field} is empty.`)
  }
  check(
    Number.isInteger(config.privacy.retentionMonths) && config.privacy.retentionMonths > 0,
    'privacy.retentionMonths must be a whole number of months.',
  )

  // Details the law says must be on a live site (see src/lib/trading.ts)
  if (!config.isDemo) {
    const isFilled = (value: string | undefined) => Boolean(value?.trim())
    const { businessType, privacy } = config
    check(
      BUSINESS_TYPES.includes(businessType),
      `businessType is "${businessType ?? ''}". It must be 'limited-company', 'sole-trader' or 'partnership'.`,
    )
    if (businessType === 'limited-company') {
      check(isFilled(config.registeredName), 'registeredName is empty. A limited company must show its full registered name.')
      check(
        isFilled(config.placeOfRegistration),
        "placeOfRegistration is empty. A limited company must show where it is registered, such as 'England and Wales'.",
      )
      check(isFilled(privacy.companyNumber), 'privacy.companyNumber is empty. A limited company must show its company number.')
    }
    if (businessType === 'sole-trader') {
      check(isFilled(config.proprietorName), "proprietorName is empty. A sole trader must show the owner's name.")
    }
    check(isFilled(config.businessName), 'businessName is empty. Every business must show its name.')
    check(
      isFilled(privacy.address),
      businessType === 'limited-company'
        ? 'privacy.address is empty. A limited company must show its registered office.'
        : 'privacy.address is empty. Every business must show a postal address.',
    )
    check(isFilled(privacy.contactEmail), 'privacy.contactEmail is empty. Every business must show a contact email.')
    check(isFilled(config.displayEmail), 'displayEmail is empty. Every business must show a contact email in the footer.')
    check(
      !config.features.map || config.map.provider === 'OpenStreetMap',
      `The map is switched on with "${config.map.provider}". The privacy wording is only approved for OpenStreetMap, so any other provider needs Saul's sign-off.`,
    )
  }

  // Demo content must never reach a real client's site.
  if (!config.isDemo) {
    const everything = JSON.stringify(config)
    const leftovers = ['Example Plumbing', 'example.co.uk', 'Exampleton', '01234 567890', 'SO00 0XX', 'Example review', '00000000']
    for (const text of leftovers) {
      check(!everything.includes(text), `isDemo is false, but the demo text "${text}" is still in the config.`)
    }
    check(!/^demo/i.test(config.privacy.version), `isDemo is false, but privacy.version is still "${config.privacy.version}".`)
    const { websiteHosting, emailDelivery } = config.privacy.providers
    check(
      ![websiteHosting, ...(hasForm ? [emailDelivery] : [])].some((name) => /[[\]]/.test(name) || !name.trim()),
      'isDemo is false, but privacy.providers still has placeholders. Confirm the provider names with Saul.',
    )
  }

  return problems
}
