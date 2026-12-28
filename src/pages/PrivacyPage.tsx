/**
 * Draft template: needs Saul Goodbread's sign-off before any client site goes live.
 *
 * This is the CLIENT's privacy notice, filled in from siteConfig.privacy. The
 * wording follows siteMode and contactMode, so check it in the mode the client
 * will use. Much of it is Saul's exact wording, so ask him before changing any.
 *
 * If the wording changes, change privacy.version and the server secret
 * PRIVACY_NOTICE_VERSION too, because the version is logged with every enquiry.
 */
import type { ReactNode } from 'react'
import { TICKBOX_WORDING } from '../../supabase/functions/_shared/enquiryRules.ts'
import { PageHeading } from '../components/Sections.tsx'
import { siteConfig } from '../config/siteConfig.ts'
import { isDatabaseMode, isEmailFormMode, showsEnquiryForm } from '../config/siteMode.ts'
import { mapEnabled, whatsappHref } from '../lib/site.ts'
import { tradingStatement } from '../lib/trading.ts'

const OSM_PRIVACY_POLICY = 'https://wiki.osmfoundation.org/wiki/Privacy_Policy'

const { privacy, form, map } = siteConfig

const retention = privacy.retentionMonths === 1 ? '1 month' : `${privacy.retentionMonths} months`
const statement = tradingStatement(siteConfig)
const contactRoutes = whatsappHref ? 'phone, WhatsApp or email' : 'phone or email'

const formDetails = [
  'your name',
  'your email address',
  form.fields.phone && 'your phone number, if you give it',
  form.fields.service && 'the service you are asking about, if you choose one',
  form.optionalTextFields.includes('town') && 'your town or postcode, if you give it',
  form.optionalTextFields.includes('preferredTime') && 'your preferred date or time, if you give it',
  'your message',
].filter((item) => typeof item === 'string')

const directDetails = ['your name', 'your phone number', 'your email address', 'your message']

function recipients(): string[] {
  const { websiteHosting, hostingPlatform, emailDelivery } = privacy.providers
  const host = `Website hosting and support: ${websiteHosting}${hostingPlatform && `, using ${hostingPlatform}`}`
  if (isDatabaseMode) {
    return [
      host,
      'Database, where enquiries are stored: Supabase, in its London region (eu-west-2)',
      'Spam protection: Cloudflare',
      `Email alerts that tell us about new enquiries: ${emailDelivery}`,
    ]
  }
  if (isEmailFormMode) {
    return [
      host,
      'Enquiry form service and spam protection: Cloudflare',
      `Email delivery, which sends your enquiry to our inbox, where we keep it: ${emailDelivery}`,
    ]
  }
  return [host, `The ${contactRoutes} providers that you and we use to get in touch`]
}

export function PrivacyPage() {
  const contactLink = (
    <a href={`mailto:${privacy.contactEmail}`} className="link break-words">
      {privacy.contactEmail}
    </a>
  )

  return (
    <>
      <PageHeading title="Privacy notice" intro="How we use and look after your details when you get in touch with us." />
      <div className="wrap section">
        <div className="max-w-[42rem] space-y-10">
          <p className="text-muted">
            Version {privacy.version}. Last updated {privacy.lastUpdated}.
          </p>

          <Part heading="Who we are">
            <p>
              This website is run by {privacy.legalName}
              {privacy.companyNumber && ` (company number ${privacy.companyNumber})`}, {privacy.address}. We decide how
              your details are used, which makes us the data controller.
            </p>
            {statement && <p>{statement}</p>}
            {privacy.icoNumber && (
              <p>Our registration number with the Information Commissioner's Office is {privacy.icoNumber}.</p>
            )}
            <p>For anything about your personal details, email {contactLink}.</p>
          </Part>

          <Part heading="What we collect">
            {showsEnquiryForm ? (
              <>
                <p>When you send an enquiry, we collect:</p>
                <List items={formDetails} />
                {isEmailFormMode ? (
                  <p>
                    We also record that you ticked the box to confirm you have read this notice, with the date and time,
                    the version of this notice and the wording shown: "{TICKBOX_WORDING}" This record is added to the
                    bottom of the email we receive.
                  </p>
                ) : (
                  <p>
                    We also record that you ticked the box to confirm you have read this notice, with the date and time,
                    the version of the notice and the wording shown: “{TICKBOX_WORDING}”
                  </p>
                )}
                <p>If you contact us by {contactRoutes} instead, we receive the details you choose to share.</p>
              </>
            ) : (
              <>
                <p>
                  If you contact us by {contactRoutes}, we receive the details you choose to share, such as:
                </p>
                <List items={directDetails} />
              </>
            )}
          </Part>

          <Part heading="Why we use it">
            <p>We use your details to reply to you and, if you ask for one, to prepare a quote.</p>
            <p>
              Our legal basis is our legitimate interest in answering people who contact us and, where you are thinking
              of using our services, taking steps you have asked for before a contract.
              {showsEnquiryForm &&
                ' We do not rely on consent. The tickbox simply records that you have seen this notice.'}
            </p>
          </Part>

          {showsEnquiryForm && (
            <Part heading="Spam protection">
              <p>
                Our form uses Cloudflare Turnstile to check that it is being sent by a person. To do this, Cloudflare
                receives your IP address and some technical details about your browser. The form also has a hidden field
                that only automated programs fill in.
              </p>
              <p>
                {isDatabaseMode
                  ? 'To limit repeated messages, we keep a scrambled version of your IP address for a short time. We do not store the address itself.'
                  : 'To limit repeated messages, the form counts how many come from each IP address over a few minutes. It does not save the address.'}
              </p>
            </Part>
          )}

          <Part heading="Who we share it with">
            <p>We do not sell your details. These companies handle them so that you can get in touch with us:</p>
            <List items={recipients()} />
            {/* Shown in every mode: hosting, and Cloudflare or Resend where used,
                may involve processing outside the UK. */}
            <p>
              Some of these providers may process your details outside the UK, including in the United States. Where they
              do, the transfer is covered by UK adequacy regulations or by safeguards approved under UK data protection
              law.
            </p>
          </Part>

          <Part heading="How long we keep it">
            <p>
              {isEmailFormMode
                ? `Your enquiry is kept in our email inbox. We delete it, and any copies we make, within ${retention}.`
                : `We keep enquiries for up to ${retention}, then delete them.`}{' '}
              If you become a customer, we may keep some details for longer as part of our business records.
            </p>
          </Part>

          <Part heading="Your rights">
            <p>
              You can ask us for a copy of your details, or ask us to correct them, delete them, limit how we use them or
              pass them to someone else. You can also object to how we use them. Email {contactLink} and we will reply
              within one month.
            </p>
            <p>
              You can complain to us about how we use your details by emailing {contactLink}. We will acknowledge your
              complaint within 30 days and tell you the outcome. You can also complain to the Information Commissioner's
              Office at{' '}
              <a href="https://ico.org.uk/make-a-complaint/" className="link">
                ico.org.uk/make-a-complaint
              </a>{' '}
              or on 0303 123 1113.
            </p>
          </Part>

          <Part heading="Cookies">
            <p>This website does not use analytics or advertising cookies.</p>
            {mapEnabled && map.provider === 'OpenStreetMap' && (
              <p>
                The map on our contact page comes from OpenStreetMap, run by the OpenStreetMap Foundation. It loads only
                if you choose to show it. OpenStreetMap will then receive your IP address and may store information on
                your device. See its privacy policy:{' '}
                <a href={OSM_PRIVACY_POLICY} className="link break-words">
                  {OSM_PRIVACY_POLICY}
                </a>
                .
              </p>
            )}
            {/* Not approved wording: the build refuses other providers on a live site. */}
            {mapEnabled && map.provider !== 'OpenStreetMap' && (
              <p>
                The map on our contact page comes from {map.provider}. It loads only if you choose to show it, and{' '}
                {map.provider} will then receive your IP address.
              </p>
            )}
          </Part>
        </div>
      </div>
    </>
  )
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-6">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

function Part({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2>{heading}</h2>
      {children}
    </section>
  )
}
