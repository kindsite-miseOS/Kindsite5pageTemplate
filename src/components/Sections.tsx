/** Page sections used by more than one layout. */
import type { ReactNode } from 'react'
import { siteConfig } from '../config/siteConfig.ts'
import type { Credential, Review, ServiceItem } from '../config/types.ts'
import { ActionButtons } from './ActionButtons.tsx'
import { TickIcon } from './Icons.tsx'

export function PageHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="hero border-b border-line">
      <div className="wrap py-12 sm:py-16">
        <h1>{title}</h1>
        {intro && <p className="hero-muted mt-4 max-w-[38rem] text-lg sm:text-xl">{intro}</p>}
      </div>
    </div>
  )
}

/** Heading on the left and content on the right on wide screens. */
export function SplitSection({
  heading,
  aside,
  alt = false,
  children,
}: {
  heading: string
  aside?: ReactNode
  alt?: boolean
  children: ReactNode
}) {
  return (
    <section className={`section ${alt ? 'section-alt' : ''}`}>
      <div className="wrap grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)] lg:gap-14">
        <div>
          <h2>{heading}</h2>
          {aside && <div className="mt-4">{aside}</div>}
        </div>
        <div>{children}</div>
      </div>
    </section>
  )
}

export function ServiceList({ services, showPrices }: { services: ServiceItem[]; showPrices: boolean }) {
  return (
    <ul>
      {services.map((service) => (
        <li
          key={service.name}
          className="rule-top grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[1fr_auto] sm:items-baseline"
        >
          <h3>{service.name}</h3>
          {showPrices && service.price && (
            <p className="font-semibold text-accent sm:col-start-2 sm:row-start-1">{service.price}</p>
          )}
          <p className="max-w-[36rem] text-muted sm:col-start-1">{service.description}</p>
        </li>
      ))}
    </ul>
  )
}

export function ReviewList({ reviews }: { reviews: Review[] }) {
  return (
    <ul className="grid gap-x-10 gap-y-8 md:grid-cols-3">
      {reviews.map((review) => (
        <li key={`${review.name}-${review.quote}`}>
          <figure className="flex h-full flex-col border-l-4 border-accent pl-5">
            <blockquote className="text-lg leading-relaxed">
              <p>“{review.quote}”</p>
            </blockquote>
            <figcaption className="mt-3">
              <span className="font-semibold">{review.name}</span>
              <span className="block text-sm text-muted">{review.source}</span>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  )
}

export function CredentialList({ credentials }: { credentials: Credential[] }) {
  return (
    <ul className="grid gap-x-10 sm:grid-cols-2">
      {credentials.map((credential) => (
        <li key={credential.name} className="rule-top py-4">
          <p className="font-semibold">{credential.name}</p>
          {credential.detail && <p className="text-muted">{credential.detail}</p>}
        </li>
      ))}
    </ul>
  )
}

export function TickList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span className="mt-1 text-accent">
            <TickIcon />
          </span>
          {item}
        </li>
      ))}
    </ul>
  )
}

export function CallToAction() {
  return (
    <section className="band">
      <div className="wrap flex flex-col gap-8 py-14 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2>Get in touch</h2>
          {siteConfig.emergencyNote && <p className="mt-3 text-lg">{siteConfig.emergencyNote}</p>}
        </div>
        <ActionButtons />
      </div>
    </section>
  )
}
