/** Shapes used by siteConfig.ts. You should not need to edit this per client. */

export interface SiteImage {
  /** Path under public/, for example "/images/van.jpg". */
  src: string
  /** Describes the image for people who can't see it. Required: the build fails if empty. */
  alt: string
}

/** Whether the site has a database. See siteMode.ts for what each mode does. */
export type SiteMode = 'static' | 'database'
/** How visitors get in touch on a site with no database. */
export type ContactMode = 'direct-only' | 'email-form'
export type BusinessType = 'limited-company' | 'sole-trader' | 'partnership'
export type StylePreset = 'clean-modern' | 'warm-traditional' | 'bold-direct'
export type PrimaryAction = 'call' | 'form' | 'whatsapp' | 'visit'
export type Weekday =
  | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'

export interface Brand {
  colours: {
    /** Main brand colour: buttons, links and the main bands of colour. */
    primary: string
    /** Dark supporting colour: the footer. */
    secondary: string
    /** Small highlights: rules, prices, review marks. */
    accent: string
    background: string
    /** Panels and alternate sections. */
    surface: string
    text: string
    mutedText: string
    /** Text shown on top of primary and secondary. */
    buttonText: string
  }
  logo: SiteImage
  /** Set to false when the logo image already contains the business name. */
  showNameBesideLogo: boolean
  favicon: string
  /** 1200 x 630 PNG or JPG, shown when the site is shared on social media. */
  shareImage: SiteImage
}

export interface Address {
  lines: string[]
  town: string
  county: string
  postcode: string
}

export type OpeningHours =
  | { day: Weekday; opens: string; closes: string }
  | { day: Weekday; closed: true }

export interface ServiceItem {
  name: string
  description: string
  price?: string
}

export interface Credential {
  name: string
  detail?: string
}

export interface GalleryItem {
  image: string
  alt: string
  caption?: string
  beforeImage?: string
  beforeAlt?: string
}

export interface Review {
  quote: string
  name: string
  source: string
}

export interface PageBase {
  /** Page heading (h1). The Home page uses heroHeading instead. */
  title: string
  navLabel: string
  /** "/" for Home; otherwise a slash then lower-case letters, numbers and hyphens. */
  slug: string
  seoTitle: string
  seoDescription: string
}

export interface HomePage extends PageBase {
  key: 'home'
  heroHeading: string
  heroIntro: string
  heroImage: SiteImage
  sections: {
    services: boolean
    photos: boolean
    reviews: boolean
    accreditations: boolean
    areas: boolean
    callToAction: boolean
  }
}

export interface ServicesPage extends PageBase {
  key: 'services'
  intro: string
  services: ServiceItem[]
  showPrices: boolean
  priceNote?: string
}

export interface AboutPage extends PageBase {
  key: 'about'
  intro: string
  story: string[]
  photos: (SiteImage & { caption?: string })[]
  credentialsHeading: string
  credentials: Credential[]
  differentiatorsHeading: string
  differentiators: string[]
}

export interface GalleryPage extends PageBase {
  key: 'gallery'
  intro: string
  items: GalleryItem[]
  reviews: Review[]
}

export interface ContactPage extends PageBase {
  key: 'contact'
  intro: string
  contactNote?: string
  sections: {
    phone: boolean
    email: boolean
    form: boolean
    addressOrArea: boolean
    hours: boolean
    map: boolean
    socials: boolean
  }
}

export type SitePage = HomePage | ServicesPage | AboutPage | GalleryPage | ContactPage
export type PageKey = SitePage['key']
export type OptionalTextField = 'town' | 'preferredTime'

export interface SiteConfig {
  isDemo: boolean
  demoBannerText: string
  siteMode: SiteMode
  contactMode: ContactMode
  siteUrl: string
  stylePreset: StylePreset
  toneWords: string[]
  brand: Brand

  businessName: string
  businessType: BusinessType
  registeredName: string
  placeOfRegistration: string
  proprietorName: string
  summary: string
  /** schema.org type, for example "Plumber", "Electrician", "HairSalon" or "LocalBusiness". */
  schemaType: string
  trade: string
  areasCovered: string[]
  primaryActions: PrimaryAction[]

  phone: string
  phoneE164: string
  whatsappNumber: string
  displayEmail: string
  address: Address
  showAddress: boolean
  openingHours: OpeningHours[]
  emergencyNote?: string
  socialLinks: { label: string; url: string }[]

  features: {
    stickyTapToCall: boolean
    whatsappButton: boolean
    map: boolean
  }
  map: {
    /** Name of the map provider, shown to visitors before they load it. */
    provider: string
    embedUrl: string
  }

  pages: SitePage[]

  form: {
    fields: { name: true; email: true; phone: boolean; service: boolean; message: true }
    optionalTextFields: OptionalTextField[]
    successMessage: string
    errorMessage: string
  }

  privacy: {
    legalName: string
    companyNumber?: string
    address: string
    icoNumber?: string
    contactEmail: string
    version: string
    lastUpdated: string
    retentionMonths: number
    providers: {
      websiteHosting: string
      hostingPlatform: '' | 'Cloudflare Pages' | 'Lovable'
      emailDelivery: string
    }
  }

  footer: {
    showBuiltByKindsite: boolean
    copyrightName: string
  }
}
