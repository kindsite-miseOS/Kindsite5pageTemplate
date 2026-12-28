/**
 * The trading details UK businesses must show on their website, for the footer
 * and the privacy notice. The wording is Saul Goodbread's: do not change it
 * without asking him.
 */
import type { SiteConfig } from '../config/types.ts'

/**
 * The legal sentence for this type of business. Null for partnerships, because
 * Saul has not supplied wording for them, and null if a detail is missing: the
 * build refuses that on a live site.
 */
export function tradingStatement(config: SiteConfig): string | null {
  const { businessType, businessName, registeredName, placeOfRegistration, proprietorName, privacy } = config

  if (businessType === 'limited-company' && registeredName && placeOfRegistration && privacy.companyNumber) {
    return `${registeredName} is registered in ${placeOfRegistration}, company number ${privacy.companyNumber}. Registered office: ${privacy.address}.`
  }
  if (businessType === 'sole-trader' && proprietorName) {
    return `${businessName} is a trading name of ${proprietorName}.`
  }
  return null
}

/**
 * Every site must show an address somewhere easy to find. The limited company
 * sentence already includes it; other businesses need it added.
 */
export function footerAddress(config: SiteConfig): string | null {
  const isInStatement = config.businessType === 'limited-company' && tradingStatement(config) !== null
  return isInStatement ? null : config.privacy.address
}
