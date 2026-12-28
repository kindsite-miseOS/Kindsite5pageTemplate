import { Link } from 'react-router'
import { siteConfig } from '../config/siteConfig.ts'
import { showsEnquiryForm } from '../config/siteMode.ts'
import type { PrimaryAction } from '../config/types.ts'
import { contactPage, telHref, whatsappHref } from '../lib/site.ts'
import { MessageIcon, PhoneIcon } from './Icons.tsx'

/** The buttons from primaryActions, in the client's order. The first is solid. */
export function ActionButtons() {
  const available = siteConfig.primaryActions.filter((action) => action !== 'whatsapp' || whatsappHref)
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      {available.map((action, index) => (
        <ActionButton key={action} action={action} className={index === 0 ? 'button' : 'button button-outline'} />
      ))}
    </div>
  )
}

function ActionButton({ action, className }: { action: PrimaryAction; className: string }) {
  switch (action) {
    case 'call':
      return (
        <a href={telHref} className={className}>
          <PhoneIcon />
          Call {siteConfig.phone}
        </a>
      )
    case 'whatsapp':
      return (
        <a href={whatsappHref ?? ''} className={className}>
          <MessageIcon />
          WhatsApp us
        </a>
      )
    case 'form':
      return (
        <Link to={contactPage.slug} className={className}>
          {showsEnquiryForm ? 'Send an enquiry' : 'Contact us'}
        </Link>
      )
    case 'visit':
      return (
        <Link to={contactPage.slug} className={className}>
          Find us
        </Link>
      )
  }
}
