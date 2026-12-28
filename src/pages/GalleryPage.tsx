import { CallToAction, PageHeading, ReviewList } from '../components/Sections.tsx'
import type { GalleryPage as GalleryPageConfig } from '../config/types.ts'

export function GalleryPage({ page }: { page: GalleryPageConfig }) {
  return (
    <>
      <PageHeading title={page.title} intro={page.intro} />
      <div className="wrap section">
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2">
          {page.items.map((item) =>
            item.beforeImage ? (
              <li key={item.image} className="sm:col-span-2">
                <figure>
                  <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
                    <LabelledImage label="Before" src={item.beforeImage} alt={item.beforeAlt ?? ''} />
                    <LabelledImage label="After" src={item.image} alt={item.alt} />
                  </div>
                  {item.caption && <figcaption className="mt-3 font-semibold">{item.caption}</figcaption>}
                </figure>
              </li>
            ) : (
              <li key={item.image}>
                <figure>
                  <div className="aspect-[4/3]">
                    <img src={item.image} alt={item.alt} className="image" loading="lazy" />
                  </div>
                  {item.caption && <figcaption className="mt-3 font-semibold">{item.caption}</figcaption>}
                </figure>
              </li>
            ),
          )}
        </ul>
      </div>
      {page.reviews.length > 0 && (
        <section className="section section-alt">
          <div className="wrap">
            <h2 className="mb-8">What customers say</h2>
            <ReviewList reviews={page.reviews} />
          </div>
        </section>
      )}
      <CallToAction />
    </>
  )
}

function LabelledImage({ label, src, alt }: { label: string; src: string; alt: string }) {
  return (
    <div className="relative aspect-[4/3]">
      <img src={src} alt={alt} className="image" loading="lazy" />
      <span className="absolute top-0 left-0 rounded-tl-card rounded-br-card bg-secondary px-4 py-1.5 font-semibold text-on-primary">
        {label}
      </span>
    </div>
  )
}
