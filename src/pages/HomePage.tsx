import { Link } from 'react-router'
import { ActionButtons } from '../components/ActionButtons.tsx'
import {
  CallToAction,
  CredentialList,
  ReviewList,
  ServiceList,
  SplitSection,
} from '../components/Sections.tsx'
import { siteConfig } from '../config/siteConfig.ts'
import type { HomePage as HomePageConfig } from '../config/types.ts'
import { pagesOf } from '../lib/site.ts'

export function HomePage({ page }: { page: HomePageConfig }) {
  const { sections } = page
  // Home reuses content from the other pages, so it only needs typing once.
  const servicesPage = pagesOf('services')[0]
  const aboutPage = pagesOf('about')[0]
  const galleryPage = pagesOf('gallery')[0]

  return (
    <>
      <section className="hero">
        <div className="wrap grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-20">
          <div>
            <h1>{page.heroHeading}</h1>
            <p className="hero-muted mt-5 mb-8 max-w-[34rem] text-lg sm:text-xl">{page.heroIntro}</p>
            <ActionButtons />
          </div>
          <div className="aspect-[4/3]">
            <img src={page.heroImage.src} alt={page.heroImage.alt} className="image" fetchPriority="high" />
          </div>
        </div>
      </section>

      {sections.services && servicesPage && (
        <SplitSection
          alt
          heading={servicesPage.title}
          aside={
            <>
              <p className="text-muted">{servicesPage.intro}</p>
              <p className="mt-4">
                <Link to={servicesPage.slug} className="link">
                  More about {servicesPage.navLabel.toLowerCase()}
                </Link>
              </p>
            </>
          }
        >
          <ServiceList services={servicesPage.services.slice(0, 6)} showPrices={false} />
        </SplitSection>
      )}

      {sections.photos && galleryPage && (
        <section className="section">
          <div className="wrap">
            <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
              <h2>{galleryPage.title}</h2>
              <Link to={galleryPage.slug} className="link">
                See more photos
              </Link>
            </div>
            <ul className="grid gap-4 sm:grid-cols-3">
              {galleryPage.items.slice(0, 3).map((item) => (
                <li key={item.image} className="aspect-[4/3]">
                  <img src={item.image} alt={item.alt} className="image" loading="lazy" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {sections.reviews && galleryPage && (
        <section className="section section-alt">
          <div className="wrap">
            <h2 className="mb-8">What customers say</h2>
            <ReviewList reviews={galleryPage.reviews.slice(0, 3)} />
          </div>
        </section>
      )}

      {sections.accreditations && aboutPage && (
        <SplitSection heading={aboutPage.credentialsHeading}>
          <CredentialList credentials={aboutPage.credentials} />
        </SplitSection>
      )}

      {sections.areas && (
        <SplitSection heading="Areas we cover" alt>
          <ul className="flex flex-wrap gap-x-8 gap-y-2 text-lg font-semibold sm:text-xl">
            {siteConfig.areasCovered.map((area) => (
              <li key={area}>{area}</li>
            ))}
          </ul>
        </SplitSection>
      )}

      {sections.callToAction && <CallToAction />}
    </>
  )
}
