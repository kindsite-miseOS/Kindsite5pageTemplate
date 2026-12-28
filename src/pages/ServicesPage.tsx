import { CallToAction, PageHeading, ServiceList } from '../components/Sections.tsx'
import type { ServicesPage as ServicesPageConfig } from '../config/types.ts'

/** A list with descriptions and optional prices. Also suits menus, price lists and FAQs. */
export function ServicesPage({ page }: { page: ServicesPageConfig }) {
  return (
    <>
      <PageHeading title={page.title} intro={page.intro} />
      <div className="wrap section">
        {/* Keeps the heading order right: the list below uses h3. */}
        <h2 className="sr-only">{page.title}: full list</h2>
        <ServiceList services={page.services} showPrices={page.showPrices} />
        {page.showPrices && page.priceNote && <p className="rule-top pt-5 text-muted">{page.priceNote}</p>}
      </div>
      <CallToAction />
    </>
  )
}
