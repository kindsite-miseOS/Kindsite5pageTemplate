import { Link } from 'react-router'
import { siteConfig } from '../config/siteConfig.ts'
import { telHref } from '../lib/site.ts'
import { footerAddress, tradingStatement } from '../lib/trading.ts'

const currentYear = new Date().getFullYear()
const statement = tradingStatement(siteConfig)
const address = footerAddress(siteConfig)

export function Footer() {
  const { businessName, summary, phone, displayEmail, pages, footer, features } = siteConfig
  const linkClass = 'inline-block py-1 underline-offset-4 hover:underline'

  return (
    // The extra space on mobiles keeps the footer clear of the sticky call bar.
    <footer className={`bg-secondary text-on-primary ${features.stickyTapToCall ? 'pb-24 md:pb-0' : ''}`}>
      <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div>
          <p className="text-lg font-bold">{businessName}</p>
          <p className="mt-2 max-w-sm">{summary}</p>
        </div>
        <nav aria-label="Footer">
          <ul>
            {pages.map((page) => (
              <li key={page.slug}>
                <Link to={page.slug} className={linkClass}>
                  {page.navLabel}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ul className="break-words">
          <li>
            <a href={telHref} className={linkClass}>
              {phone}
            </a>
          </li>
          <li>
            <a href={`mailto:${displayEmail}`} className={linkClass}>
              {displayEmail}
            </a>
          </li>
        </ul>
      </div>
      <div className="wrap">
        <div className="border-t border-on-primary/25 py-6 text-sm">
          <div className="mb-3 space-y-1">
            {statement && <p>{statement}</p>}
            {address && (
              <p>
                {businessName}, {address}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <p>
              © {currentYear} {footer.copyrightName}
            </p>
            <Link to="/privacy" className={`${linkClass} underline`}>
              Privacy Notice
            </Link>
            {footer.showBuiltByKindsite && (
              <a href="https://kindsite.mise-os.app" className={`${linkClass} sm:ml-auto`}>
                Built by Kindsite
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  )
}
