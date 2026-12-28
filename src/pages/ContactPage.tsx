import type { ReactNode } from 'react'
import { EnquiryForm } from '../components/EnquiryForm.tsx'
import { MessageIcon, PhoneIcon } from '../components/Icons.tsx'
import { MapEmbed } from '../components/MapEmbed.tsx'
import { PageHeading } from '../components/Sections.tsx'
import { siteConfig } from '../config/siteConfig.ts'
import { showsEnquiryForm } from '../config/siteMode.ts'
import type { ContactPage as ContactPageConfig } from '../config/types.ts'
import { addressLines, formatHours, mapEnabled, telHref, whatsappHref } from '../lib/site.ts'

export function ContactPage({ page }: { page: ContactPageConfig }) {
  return (
    <>
      <PageHeading title={page.title} intro={page.intro} />
      <div className="wrap section">
        {showsEnquiryForm ? <WithForm page={page} /> : <DirectOnly page={page} />}
        {mapEnabled && (
          <section className="mt-16">
            <h2 className="mb-6">Map</h2>
            <MapEmbed />
          </section>
        )}
      </div>
    </>
  )
}

/** Database and "email-form" modes: the enquiry form, with other details beside it. */
function WithForm({ page }: { page: ContactPageConfig }) {
  const { sections } = page
  const { phone, displayEmail, emergencyNote } = siteConfig
  return (
    <div className="grid gap-14 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-20">
      <section aria-labelledby="enquiry-heading">
        <h2 id="enquiry-heading">Send an enquiry</h2>
        <ContactNote note={page.contactNote} className="mt-5" />
        <div className="mt-8">
          <EnquiryForm />
        </div>
      </section>
      <div className="space-y-9">
        {sections.phone && (
          <Detail heading="Call us">
            <a href={telHref} className="link text-2xl font-bold">
              {phone}
            </a>
            {whatsappHref && (
              <p className="mt-2">
                <a href={whatsappHref} className="link">
                  Message us on WhatsApp
                </a>
              </p>
            )}
            {emergencyNote && <p className="mt-3">{emergencyNote}</p>}
          </Detail>
        )}
        {sections.email && (
          <Detail heading="Email us">
            <a href={`mailto:${displayEmail}`} className="link break-words">
              {displayEmail}
            </a>
          </Detail>
        )}
        <CommonDetails page={page} />
      </div>
    </div>
  )
}

/** "direct-only" mode: no form, so the ways to get in touch take centre stage. */
function DirectOnly({ page }: { page: ContactPageConfig }) {
  const { sections } = page
  const { phone, displayEmail, emergencyNote } = siteConfig
  return (
    <>
      <div className="grid gap-5 md:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
        {sections.phone && (
          <ContactCard heading="Call us" text={emergencyNote}>
            <a href={telHref} className="button w-full">
              <PhoneIcon />
              Call {phone}
            </a>
          </ContactCard>
        )}
        {whatsappHref && (
          <ContactCard heading="WhatsApp us" text="Send a message, with photos if they help.">
            <a href={whatsappHref} className="button w-full">
              <MessageIcon />
              Open WhatsApp
            </a>
          </ContactCard>
        )}
        {sections.email && (
          <ContactCard heading="Email us" text={displayEmail}>
            <a href={`mailto:${displayEmail}`} className="button w-full">
              Write an email
            </a>
          </ContactCard>
        )}
      </div>
      <ContactNote note={page.contactNote} className="mt-5" />
      <div className="mt-14 grid gap-x-14 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        <CommonDetails page={page} />
      </div>
    </>
  )
}

function ContactCard({ heading, text, children }: { heading: string; text?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col rounded-card border-2 border-primary p-6">
      <h2 className="text-2xl">{heading}</h2>
      {text && <p className="mt-2 mb-6 break-words text-muted">{text}</p>}
      <div className="mt-auto">{children}</div>
    </section>
  )
}

function ContactNote({ note, className }: { note: string | undefined; className: string }) {
  if (!note) return null
  return (
    <div className={`rounded-card bg-surface p-5 ${className}`}>
      <h3>Before you get in touch</h3>
      <p className="mt-1">{note}</p>
    </div>
  )
}

/** Address, areas, opening hours and social links, shown in every mode. */
function CommonDetails({ page }: { page: ContactPageConfig }) {
  const { sections } = page
  const { showAddress, areasCovered, openingHours, socialLinks } = siteConfig
  return (
    <>
      {sections.addressOrArea && showAddress && (
        <Detail heading="Find us">
          <address className="not-italic">
            {addressLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
        </Detail>
      )}
      {sections.addressOrArea && areasCovered.length > 0 && (
        <Detail heading="Areas we cover">
          <p>{areasCovered.join(', ')}</p>
        </Detail>
      )}
      {sections.hours && (
        <Detail heading="Opening hours">
          <dl className="max-w-xs">
            {openingHours.map((hours) => (
              <div key={hours.day} className="grid grid-cols-[7.5rem_1fr] py-0.5">
                <dt>{hours.day}</dt>
                <dd className="text-muted">{formatHours(hours)}</dd>
              </div>
            ))}
          </dl>
        </Detail>
      )}
      {sections.socials && socialLinks.length > 0 && (
        <Detail heading="Follow us">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {socialLinks.map((link) => (
              <li key={link.url}>
                <a href={link.url} className="link" rel="noopener noreferrer">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </Detail>
      )}
    </>
  )
}

function Detail({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-xl">{heading}</h2>
      {children}
    </section>
  )
}
