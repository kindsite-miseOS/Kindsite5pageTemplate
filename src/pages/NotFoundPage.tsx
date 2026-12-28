import { Link } from 'react-router'
import { PageHeading } from '../components/Sections.tsx'
import { siteConfig } from '../config/siteConfig.ts'

export function NotFoundPage() {
  return (
    <>
      <PageHeading
        title="We can't find that page"
        intro="It may have moved, or the address may have been typed differently. Try one of these instead."
      />
      <div className="wrap section">
        <ul className="max-w-md">
          {siteConfig.pages.map((page) => (
            <li key={page.slug} className="rule-top">
              <Link to={page.slug} className="link block py-4 text-lg">
                {page.navLabel}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
