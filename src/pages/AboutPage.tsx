import {
  CallToAction,
  CredentialList,
  PageHeading,
  SplitSection,
  TickList,
} from '../components/Sections.tsx'
import type { AboutPage as AboutPageConfig } from '../config/types.ts'

/** Story, photos and credentials. Also suits "Meet the Team". */
export function AboutPage({ page }: { page: AboutPageConfig }) {
  return (
    <>
      <PageHeading title={page.title} intro={page.intro} />
      <section className="section">
        <div className={`wrap grid gap-10 lg:gap-16 ${page.photos.length > 0 ? 'lg:grid-cols-2' : ''}`}>
          <div className="max-w-[38rem] space-y-5 text-lg">
            {page.story.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          {page.photos.length > 0 && (
            <div className="space-y-8">
              {page.photos.map((photo) => (
                <figure key={photo.src}>
                  <div className="aspect-[4/3]">
                    <img src={photo.src} alt={photo.alt} className="image" />
                  </div>
                  {photo.caption && <figcaption className="mt-3 text-muted">{photo.caption}</figcaption>}
                </figure>
              ))}
            </div>
          )}
        </div>
      </section>
      {page.differentiators.length > 0 && (
        <SplitSection heading={page.differentiatorsHeading} alt>
          <TickList items={page.differentiators} />
        </SplitSection>
      )}
      {page.credentials.length > 0 && (
        <SplitSection heading={page.credentialsHeading}>
          <CredentialList credentials={page.credentials} />
        </SplitSection>
      )}
      <CallToAction />
    </>
  )
}
