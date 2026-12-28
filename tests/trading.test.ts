/** Trading details and map rules for live sites. Uses its own complete config. */
import { describe, expect, it } from 'vitest'
import { siteConfig } from '../src/config/siteConfig.ts'
import type { BusinessType, SiteConfig } from '../src/config/types.ts'
import { validateSiteConfig } from '../src/config/validate.ts'
import { footerAddress, tradingStatement } from '../src/lib/trading.ts'

/** A complete live config of each type, with no demo text left in it. */
function live(businessType: BusinessType): SiteConfig {
  const text = JSON.stringify(siteConfig)
    .replaceAll('Example Plumbing', 'Harbour Heating')
    .replaceAll('example.co.uk', 'harbour.test')
    .replaceAll('Exampleton', 'Harbourton')
    .replaceAll('01234 567890', '01632 960000')
    .replaceAll('SO00 0XX', 'SO99 9ZZ')
    .replaceAll('Example review', 'Website review')
  const config = JSON.parse(text) as SiteConfig
  const isCompany = businessType === 'limited-company'
  return {
    ...config,
    isDemo: false,
    businessType,
    businessName: 'Harbour Heating',
    displayEmail: 'hello@harbour.test',
    registeredName: isCompany ? 'Harbour Heating Ltd' : '',
    placeOfRegistration: isCompany ? 'Scotland' : '',
    proprietorName: businessType === 'sole-trader' ? 'Sam Harbour' : '',
    features: { ...config.features, map: false },
    privacy: {
      ...config.privacy,
      companyNumber: isCompany ? 'SC123456' : '',
      address: '2 Quay Road, Harbourton, SO99 9ZZ',
      contactEmail: 'privacy@harbour.test',
      version: '1',
      providers: { websiteHosting: 'Mise-OS Limited (Kindsite)', hostingPlatform: '', emailDelivery: 'Resend' },
    },
  }
}

const problems = (config: SiteConfig) => validateSiteConfig(config, () => true)
const problemsAfter = (type: BusinessType, change: (config: SiteConfig) => void) => {
  const config = live(type)
  change(config)
  return problems(config)
}

describe('trading details on a live site', () => {
  it.each(['limited-company', 'sole-trader', 'partnership'] as const)('accepts a complete %s', (type) => {
    expect(problems(live(type))).toEqual([])
  })

  it.each([undefined, '', 'charity'])('refuses a businessType of %j', (type) => {
    const found = problemsAfter('sole-trader', (c) => { c.businessType = type as never })
    expect(found).toEqual([expect.stringContaining('businessType is')])
  })

  const clear: Record<string, (config: SiteConfig) => void> = {
    registeredName: (c) => { c.registeredName = ' ' },
    placeOfRegistration: (c) => { c.placeOfRegistration = '' },
    proprietorName: (c) => { c.proprietorName = '' },
    businessName: (c) => { c.businessName = '' },
    displayEmail: (c) => { c.displayEmail = '' },
    'privacy.companyNumber': (c) => { c.privacy.companyNumber = '' },
    'privacy.address': (c) => { c.privacy.address = '' },
    'privacy.contactEmail': (c) => { c.privacy.contactEmail = '' },
  }
  const everyone = ['businessName', 'privacy.address', 'privacy.contactEmail', 'displayEmail']
  const required: [BusinessType, string][] = [
    ...['registeredName', 'placeOfRegistration', 'privacy.companyNumber', ...everyone].map(
      (field): [BusinessType, string] => ['limited-company', field],
    ),
    ...['proprietorName', ...everyone].map((field): [BusinessType, string] => ['sole-trader', field]),
    ...everyone.map((field): [BusinessType, string] => ['partnership', field]),
  ]
  it.each(required)('refuses a %s with no %s', (type, field) => {
    expect(problemsAfter(type, clear[field]!)).toEqual([expect.stringContaining(`${field} is empty`)])
  })

  it('does not insist on them in a demo', () => {
    const found = problemsAfter('limited-company', (c) => { c.isDemo = true; c.registeredName = '' })
    expect(found).toEqual([])
  })
})

describe('trading statement', () => {
  it('uses the approved sentences', () => {
    expect(tradingStatement(live('limited-company'))).toBe(
      'Harbour Heating Ltd is registered in Scotland, company number SC123456. Registered office: 2 Quay Road, Harbourton, SO99 9ZZ.',
    )
    expect(tradingStatement(live('sole-trader'))).toBe('Harbour Heating is a trading name of Sam Harbour.')
  })
  it('invents nothing for a partnership', () => {
    expect(tradingStatement(live('partnership'))).toBeNull()
  })
  it('always leaves an address in the footer', () => {
    expect(footerAddress(live('limited-company'))).toBeNull()
    expect(footerAddress(live('sole-trader'))).toBe('2 Quay Road, Harbourton, SO99 9ZZ')
    expect(footerAddress(live('partnership'))).toBe('2 Quay Road, Harbourton, SO99 9ZZ')
  })
})

describe('map provider', () => {
  const withMap = (isDemo: boolean, provider: string) =>
    problemsAfter('sole-trader', (c) => { c.isDemo = isDemo; c.features.map = true; c.map.provider = provider })

  it('allows only OpenStreetMap on a live site', () => {
    expect(withMap(false, 'OpenStreetMap')).toEqual([])
    expect(withMap(false, 'Google Maps')).toEqual([expect.stringContaining("needs Saul's sign-off")])
    expect(withMap(true, 'Google Maps')).toEqual([])
  })
})
