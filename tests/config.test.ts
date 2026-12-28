import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { siteConfig } from '../src/config/siteConfig.ts'
import type { SiteConfig } from '../src/config/types.ts'
import { validateSiteConfig } from '../src/config/validate.ts'
import { contrastRatio } from '../src/lib/contrast.ts'
import { formatTime } from '../src/lib/site.ts'

/** Starts from a known mode, so these pass whatever the client's config says. */
const problemsAfter = (change: (config: SiteConfig) => void) => {
  const config = structuredClone(siteConfig)
  config.siteMode = 'database'
  for (const page of config.pages) if (page.key === 'contact') page.sections.form = true
  change(config)
  return validateSiteConfig(config, (path) => existsSync(`public${path}`)).join('\n')
}

describe('siteConfig checks', () => {
  it('accepts the config in the repo', () => {
    expect(validateSiteConfig(siteConfig, (path) => existsSync(`public${path}`))).toEqual([])
  })
  it('accepts every mode', () => {
    expect(problemsAfter((c) => { c.siteMode = 'static' })).toBe('')
    expect(problemsAfter((c) => { c.siteMode = 'static'; c.contactMode = 'direct-only' })).toBe('')
  })
  it('rejects an unknown mode', () => {
    expect(problemsAfter((c) => { c.siteMode = 'databse' as never })).toContain('siteMode is "databse"')
    expect(problemsAfter((c) => { c.contactMode = 'none' as never })).toContain('contactMode is "none"')
  })
  it('rejects a switched-off form in a form mode, but ignores it in direct-only', () => {
    const formOff = (c: SiteConfig) => {
      for (const page of c.pages) if (page.key === 'contact') page.sections.form = false
    }
    expect(problemsAfter(formOff)).toContain('form is switched off')
    expect(problemsAfter((c) => { formOff(c); c.siteMode = 'static'; c.contactMode = 'direct-only' })).toBe('')
  })
  it('insists on exactly 5 pages with usable, unique slugs', () => {
    expect(problemsAfter((c) => { c.pages.pop() })).toContain('exactly 5 pages')
    expect(problemsAfter((c) => { c.pages[1]!.slug = '/admin' })).toContain('reserved')
    expect(problemsAfter((c) => { c.pages[1]!.slug = c.pages[2]!.slug })).toContain('used twice')
    expect(problemsAfter((c) => { c.pages[1]!.slug = 'Our Services' })).toContain('must be a slash')
  })
  it('rejects missing alt text, missing files and poor contrast', () => {
    expect(problemsAfter((c) => { c.brand.logo.alt = ' ' })).toContain('no alt text')
    expect(problemsAfter((c) => { c.brand.logo.src = '/images/nope.svg' })).toContain('does not exist')
    expect(problemsAfter((c) => { c.brand.colours.mutedText = '#aaaaaa' })).toContain('Colour contrast')
  })
  it('stops demo content reaching a real client site', () => {
    const problems = problemsAfter((c) => {
      c.isDemo = false
      c.businessName = 'Example Plumbing Co.'
      c.privacy.providers.websiteHosting = '[to be confirmed]'
    })
    expect(problems).toContain('demo text "Example Plumbing"')
    expect(problems).toContain('placeholders')
  })
  it('refuses a demo privacy notice version on a live site', () => {
    expect(problemsAfter((c) => { c.isDemo = false; c.privacy.version = 'demo-9' })).toContain('still "demo-9"')
  })
  it('measures contrast and formats times', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect([formatTime('08:00'), formatTime('17:30'), formatTime('12:00'), formatTime('00:15')]).toEqual([
      '8am', '5.30pm', '12pm', '12.15am',
    ])
  })
})
