/**
 * THE ONE FILE TO EDIT FOR EACH CLIENT.
 *
 * Every client-specific detail on the website comes from here, plus the image
 * files in public/images/. The codes in brackets, such as (A1), are question
 * numbers in the Kindsite discovery questionnaire.
 *
 * EVERYTHING IN THIS FILE IS PUBLIC. It is sent to every visitor's browser, so
 * never put private client notes, passwords, keys or the enquiry alert email
 * address in it.
 *
 * Some questionnaire answers are NOT website content and are handled outside
 * this file:
 *   - Copywriting choice (C18, C22, C26, C30, C34, C35)
 *   - Domain and email provider details (E44, E45)
 *   - Photo rights (E46)
 *   - Who approves the site (E48)
 *   - Other notes (E49)
 *
 * `npm run build` checks this file and stops with a plain-English list of
 * anything that is missing or wrong. See src/config/validate.ts.
 */
import type { SiteConfig } from './types.ts'

export type { SiteConfig } from './types.ts'

export const siteConfig: SiteConfig = {
  // ---------------------------------------------------------------------------
  // Site and demo
  // ---------------------------------------------------------------------------

  // MUST be false for every real client. While true, a banner shows on every
  // public page.
  isDemo: true,
  demoBannerText:
    'EXAMPLE / DEMO ONLY. This is a fictional business used to show a Kindsite website.',

  // The database switch. 'database' gives the client an enquiry form that saves
  // to their own Supabase project, plus /admin. 'static' needs no database.
  siteMode: 'database',

  // Only used when siteMode is 'static':
  //   'email-form'   the same form, emailed to the client. Nothing is stored
  //   'direct-only'  no form, just call, WhatsApp and email contact cards
  contactMode: 'email-form',

  // The live address, with https:// and no slash at the end. Used for canonical
  // tags, social sharing, the sitemap and business schema.
  siteUrl: 'https://example.co.uk',

  // Overall look (B8): 'clean-modern', 'warm-traditional' or 'bold-direct'.
  stylePreset: 'clean-modern',

  // Up to three words describing the tone (B12). For reference only.
  toneWords: ['friendly', 'straightforward', 'reliable'],

  // Brand (B11). Colours are six-digit hex codes. The build checks that every
  // text and background pair meets WCAG AA contrast.
  brand: {
    colours: {
      primary: '#0f4c5c',
      secondary: '#0a2f3a',
      accent: '#a8481f',
      background: '#ffffff',
      surface: '#edf3f3',
      text: '#14262b',
      mutedText: '#4a5e64',
      buttonText: '#ffffff',
    },
    logo: { src: '/images/logo.svg', alt: 'Example Plumbing Co. logo' },
    showNameBesideLogo: true,
    favicon: '/favicon.svg',
    shareImage: {
      src: '/images/share.png',
      alt: 'Example Plumbing Co., a fictional plumbing business used as a demo',
    },
  },

  // ---------------------------------------------------------------------------
  // Business (questionnaire section A)
  // ---------------------------------------------------------------------------

  businessName: 'Example Plumbing Co.', // (A1)

  // Trading details the law says a business website must show. They appear in
  // the footer and the privacy notice. The address and, for a limited company,
  // the company number come from the privacy section further down.
  //
  // 'limited-company', 'sole-trader' or 'partnership'. For a partnership, ask
  // Saul first: he has not supplied a legal sentence for them yet.
  businessType: 'limited-company',
  // Limited companies: the full name exactly as shown at Companies House. It
  // can be the same as businessName. Otherwise leave ''.
  registeredName: 'Example Plumbing Co. Ltd',
  // Limited companies: 'England and Wales', 'Scotland' or 'Northern Ireland',
  // as shown at Companies House. Otherwise leave ''.
  placeOfRegistration: 'England and Wales',
  // Sole traders: the owner's own full name. Otherwise leave ''.
  proprietorName: '',

  summary: 'Reliable plumbing across the Example area', // (A2) one short line
  trade: 'Plumber',
  schemaType: 'Plumber', // the closest type listed at schema.org/LocalBusiness

  // Work the client does not want (A4) and their best customers (A6) guide the
  // copy but are never shown. Keep those answers in the client's own file.

  areasCovered: ['Exampleton', 'Upper Example', 'Sampleford', 'Placeholder Green'], // (A5)

  // What visitors should do (A7), most important first. Used for the buttons.
  // Choose from 'call', 'form', 'whatsapp' and 'visit'.
  primaryActions: ['call', 'form', 'whatsapp'],

  // ---------------------------------------------------------------------------
  // Contact (questionnaire section D)
  // ---------------------------------------------------------------------------

  phone: '01234 567890', // (D36) as shown on the page
  phoneE164: '+441234567890', // (D36) for tap-to-call: +44, then the number without its first 0
  whatsappNumber: '441234567890', // (D37) no "+" or spaces. Leave '' if not used
  displayEmail: 'hello@example.co.uk', // (D38)

  // Where enquiry alerts are sent (D39) must NOT go in this file, because this
  // file is public. Set it as the server secret ENQUIRY_ALERT_TO: on the Edge
  // Function in database mode, or on the email-form endpoint in static
  // 'email-form' mode. In static 'direct-only' mode there are no alerts, and
  // visitors write to displayEmail above, which is public by design.

  // (D40) With showAddress false, only the areas covered are shown.
  address: {
    lines: ['1 Example Street'],
    town: 'Exampleton',
    county: 'Hampshire',
    postcode: 'SO00 0XX',
  },
  showAddress: false,

  // (D41) 24-hour times, Monday first.
  openingHours: [
    { day: 'Monday', opens: '08:00', closes: '17:30' },
    { day: 'Tuesday', opens: '08:00', closes: '17:30' },
    { day: 'Wednesday', opens: '08:00', closes: '17:30' },
    { day: 'Thursday', opens: '08:00', closes: '17:30' },
    { day: 'Friday', opens: '08:00', closes: '17:00' },
    { day: 'Saturday', opens: '09:00', closes: '12:00' },
    { day: 'Sunday', closed: true },
  ],
  emergencyNote: 'Burst pipe or no water? Call any time, day or night.',

  // (D42)
  socialLinks: [
    { label: 'Facebook', url: 'https://example.co.uk/facebook' },
    { label: 'Instagram', url: 'https://example.co.uk/instagram' },
  ],

  // ---------------------------------------------------------------------------
  // Feature switches (B13)
  // ---------------------------------------------------------------------------

  features: {
    stickyTapToCall: true, // call bar fixed to the bottom of the screen on mobiles
    whatsappButton: true, // only shows if whatsappNumber is set too
    // The map comes from another company. Ask Saul to confirm the privacy
    // notice wording before switching this on for a client.
    map: false,
  },

  // Only used when features.map is true. Nothing is loaded from the provider
  // until the visitor chooses "Show map".
  map: {
    // Saul has approved the wording for OpenStreetMap only. Switching to Google
    // Maps needs him to check it again, because the notice must then name Google
    // LLC and cover the transfer to the US. The build refuses any other provider
    // on a real client site.
    provider: 'OpenStreetMap',
    embedUrl:
      'https://www.openstreetmap.org/export/embed.html?bbox=-1.42%2C50.89%2C-1.38%2C50.92&layer=mapnik',
  },

  // ---------------------------------------------------------------------------
  // Pages (questionnaire section C, titles from C14)
  // ---------------------------------------------------------------------------
  //
  // Always exactly five. Menu order follows this list. To rename a page, change
  // its title, navLabel, slug, seoTitle and seoDescription. To swap one, replace
  // the entry with another that uses a layout below:
  //   key 'services'  a list with descriptions and optional prices.
  //                   Also suits Menu, Price List, FAQs and Areas We Cover
  //   key 'about'     story, photos and credentials. Also suits Meet the Team
  //   key 'gallery'   photos, before and after pairs, and reviews
  // 'home' and 'contact' must each appear once. The others can repeat.

  pages: [
    {
      key: 'home',
      title: 'Home',
      navLabel: 'Home',
      slug: '/',
      seoTitle: 'Example Plumbing Co. | Plumber in Exampleton',
      seoDescription:
        'Reliable plumbing across the Example area. Leaks, bathrooms, boilers and heating repairs in Exampleton and nearby villages. Call or get in touch today.',
      heroHeading: 'Reliable plumbing across the Example area', // (C15)
      heroIntro:
        'From a dripping tap to a full bathroom, we turn up when we say we will, explain the price before we start and leave your home tidy.', // (C16)
      heroImage: {
        src: '/images/hero.svg',
        alt: 'Placeholder for a photo of a plumber fitting copper pipework under a sink',
      },
      // (C17) Services, photos, reviews and accreditations are taken from the
      // other pages, so they only need typing once.
      sections: {
        services: true,
        photos: true,
        reviews: true,
        accreditations: true,
        areas: true,
        callToAction: true,
      },
    },
    {
      key: 'services',
      title: 'What we do',
      navLabel: 'Services',
      slug: '/services',
      seoTitle: 'Plumbing services in Exampleton | Example Plumbing Co.',
      seoDescription:
        'Leak repairs, bathroom fitting, boiler servicing, radiators, taps and blocked drains in Exampleton and nearby villages, with clear prices.',
      intro: 'Everyday plumbing and heating work for homes and small businesses.',
      // (C20) and (C21). Leave price out of any service without one.
      services: [
        {
          name: 'Leaks and burst pipes',
          description: 'We find the leak, stop it and repair the pipe properly, not just patch it.',
          price: 'From £80',
        },
        {
          name: 'Bathroom fitting',
          description: 'Baths, showers, basins and toilets fitted from start to finish, tiling included.',
          price: 'Quoted per job',
        },
        {
          name: 'Boiler servicing',
          description: 'A yearly check to keep your boiler safe, efficient and within its warranty.',
          price: 'From £90',
        },
        {
          name: 'Radiators and heating',
          description: 'New radiators, cold spots, noisy systems, power flushing and smart thermostats.',
          price: 'From £70',
        },
        {
          name: 'Taps, toilets and showers',
          description: 'Dripping, running, stuck or simply worn out. Most repairs are done in one visit.',
          price: 'From £60',
        },
        {
          name: 'Blocked sinks and drains',
          description: 'Slow or blocked waste pipes cleared, with advice on stopping it happening again.',
          price: 'From £75',
        },
      ],
      showPrices: true,
      priceNote: 'Example prices only. We always confirm the price with you before starting work.',
    },
    {
      key: 'about',
      title: 'About us',
      navLabel: 'About',
      slug: '/about',
      seoTitle: 'About Example Plumbing Co. | Local plumbers in Exampleton',
      seoDescription:
        'A small, fictional plumbing team based in Exampleton, Hampshire. Read our story, our qualifications and how we work.',
      intro: 'A small local team that treats your home as we would our own.',
      // (C24) One entry per paragraph.
      story: [
        'Example Plumbing Co. started with one van and a simple idea: answer the phone, turn up on time and do the job properly.',
        'We are now a team of three. The person who gives you the quote is the person who does the work, so nothing gets lost along the way.',
        'Most of our work comes from people telling their neighbours about us, and we like it that way.',
      ],
      photos: [
        {
          src: '/images/team.svg',
          alt: 'Placeholder for a photo of the three-person plumbing team beside their van',
          caption: 'The team, ready for the day',
        },
      ],
      // (C25) Qualifications, accreditations, memberships, insurance, guarantees.
      credentialsHeading: 'Qualified and insured',
      credentials: [
        { name: 'Example Gas Certificate', detail: 'Fictional qualification for this demo' },
        { name: 'Example Plumbing Association', detail: 'Fictional membership for this demo' },
        { name: 'Public liability insurance', detail: 'Example cover of up to £2 million' },
        { name: '12-month guarantee', detail: 'Example guarantee on all our work' },
      ],
      differentiatorsHeading: 'How we work',
      differentiators: [
        'A clear price before any work starts',
        'A call or text when we are on our way',
        'Dust sheets down and everything cleared up after',
        'The same person from quote to finish',
      ],
    },
    {
      key: 'gallery',
      title: 'Our work',
      navLabel: 'Our work',
      slug: '/our-work',
      seoTitle: 'Our work and reviews | Example Plumbing Co.',
      seoDescription:
        'Photos of example bathrooms, boilers and pipework, with before and after pictures and example customer reviews.',
      intro: 'A few recent jobs around Exampleton.',
      // (C28) Add beforeImage and beforeAlt to show a before and after pair.
      items: [
        {
          image: '/images/bathroom-after.svg',
          alt: 'Placeholder for a photo of a finished bathroom with a walk-in shower',
          caption: 'Bathroom refit, Exampleton',
          beforeImage: '/images/bathroom-before.svg',
          beforeAlt: 'Placeholder for a photo of the same bathroom before work, with an old bath',
        },
        {
          image: '/images/boiler.svg',
          alt: 'Placeholder for a photo of a new boiler with neat copper pipework below it',
          caption: 'New boiler, Sampleford',
        },
        {
          image: '/images/radiator.svg',
          alt: 'Placeholder for a photo of a tall radiator on a hallway wall',
          caption: 'Hallway radiator, Upper Example',
        },
        {
          image: '/images/kitchen-tap.svg',
          alt: 'Placeholder for a photo of a new mixer tap over a kitchen sink',
          caption: 'Kitchen sink and tap, Placeholder Green',
        },
        {
          image: '/images/pipework.svg',
          alt: 'Placeholder for a photo of straight copper pipework on a utility room wall',
          caption: 'Utility room pipework, Exampleton',
        },
      ],
      // (C29) Only use reviews the client has permission to share.
      reviews: [
        {
          quote: 'Came out the same day, found the leak and had it fixed within the hour.',
          name: 'Customer A',
          source: 'Example review',
        },
        {
          quote: 'Our new bathroom is lovely, and the house was left spotless every evening.',
          name: 'Customer B',
          source: 'Example review',
        },
        {
          quote: 'A clear price up front and no surprises at the end. I would use them again.',
          name: 'Customer C',
          source: 'Example review',
        },
      ],
    },
    {
      key: 'contact',
      title: 'Contact us',
      navLabel: 'Contact',
      slug: '/contact',
      seoTitle: 'Contact Example Plumbing Co. | Plumber in Exampleton',
      seoDescription:
        'Call 01234 567890 or get in touch with Example Plumbing Co. We cover Exampleton and nearby villages.',
      intro: 'Call for anything urgent, or send us a message and we will reply within one working day.',
      // (C33)
      contactNote:
        'It helps to know what has gone wrong, when it started and whether you can turn your water off at the stopcock.',
      // (C32) The map also needs features.map to be true. The form follows
      // siteMode and contactMode: leave it true for the two form modes. It is
      // ignored in 'direct-only' mode, which never shows a form.
      sections: {
        phone: true,
        email: true,
        form: true,
        addressOrArea: true,
        hours: true,
        map: true,
        socials: true,
      },
    },
  ],

  // ---------------------------------------------------------------------------
  // Enquiry form (D43). Not used in static 'direct-only' mode
  // ---------------------------------------------------------------------------

  form: {
    // Name, email and message are always on. The service list is built from the
    // first page that uses the 'services' layout, plus "Other".
    fields: { name: true, email: true, phone: true, service: true, message: true },
    // Up to two extra plain text fields: 'town' ("Town or postcode") and
    // 'preferredTime' ("Preferred date or time").
    optionalTextFields: [],
    successMessage: 'Thank you. Your enquiry has been sent and we will reply within one working day.',
    errorMessage: 'Sorry, your enquiry was not sent. Please try again, or call us instead.',
  },

  // ---------------------------------------------------------------------------
  // Privacy notice (E47)
  // ---------------------------------------------------------------------------

  privacy: {
    legalName: 'Example Plumbing Co. Ltd',
    // Limited companies only, otherwise leave ''. Shown in the footer too.
    companyNumber: '00000000',
    // Always shown in the footer and the privacy notice, because the law says it
    // must be easy to find. Limited companies: the registered office. Everyone
    // else: the business address. This does not change showAddress above.
    address: '1 Example Street, Exampleton, Hampshire, SO00 0XX',
    icoNumber: '', // leave '' if there isn't one
    contactEmail: 'hello@example.co.uk',
    // Change the version whenever the notice changes, and set the server secret
    // PRIVACY_NOTICE_VERSION to exactly the same value, or the form will refuse
    // every enquiry. The notice wording follows siteMode and contactMode.
    version: 'demo-2',
    lastUpdated: '28 December 2026',
    retentionMonths: 12,
    // Named in the privacy notice. Saul has approved these names, so ask him
    // before changing them. The build refuses square brackets on a real client site.
    providers: {
      websiteHosting: 'Mise-OS Limited (Kindsite)',
      // The platform underneath, once known: 'Cloudflare Pages' or 'Lovable'.
      // Leave '' if not known.
      hostingPlatform: '',
      // The service that sends enquiry emails. Not used in 'direct-only' mode.
      emailDelivery: 'Resend',
    },
  },

  // ---------------------------------------------------------------------------
  // Footer
  // ---------------------------------------------------------------------------

  footer: {
    showBuiltByKindsite: true,
    copyrightName: 'Example Plumbing Co.',
  },
}
