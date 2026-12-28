import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { siteConfig } from '../config/siteConfig.ts'
import { telHref } from '../lib/site.ts'
import { PhoneIcon } from './Icons.tsx'

export function Header() {
  const { brand, businessName, pages, phone } = siteConfig
  const { pathname } = useLocation()
  const [openOn, setOpenOn] = useState<string | null>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  // Tied to the path it was opened on, so moving to another page closes it.
  const isOpen = openOn === pathname

  useEffect(() => {
    if (!isOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpenOn(null)
      menuButton.current?.focus()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [isOpen])

  return (
    <header className="border-b border-line bg-canvas">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-4 py-4 lg:gap-x-8">
        <Link to="/" className="flex min-w-0 flex-1 items-center gap-3 text-lg leading-tight font-bold lg:flex-none">
          <img
            src={brand.logo.src}
            // The name beside the logo already says it, so avoid repeating it.
            alt={brand.showNameBesideLogo ? '' : brand.logo.alt}
            className="h-11 w-auto max-w-52"
          />
          {brand.showNameBesideLogo && <span>{businessName}</span>}
        </Link>

        <button
          ref={menuButton}
          type="button"
          aria-expanded={isOpen}
          aria-controls="main-menu"
          onClick={() => setOpenOn(isOpen ? null : pathname)}
          className="button button-outline min-h-11 px-4 lg:hidden"
        >
          {isOpen ? 'Close' : 'Menu'}
        </button>

        <nav
          id="main-menu"
          aria-label="Main"
          className={`${isOpen ? 'block' : 'hidden'} w-full lg:block lg:w-auto`}
        >
          <ul className="mt-4 flex flex-col border-t border-line lg:mt-0 lg:flex-row lg:items-center lg:gap-7 lg:border-0">
            {pages.map((page) => (
              <li key={page.slug} className="border-b border-line lg:border-0">
                <NavLink
                  to={page.slug}
                  end
                  className={({ isActive }) =>
                    `block py-3 font-semibold decoration-2 underline-offset-8 hover:underline lg:py-2 ${
                      isActive ? 'text-primary underline' : ''
                    }`
                  }
                >
                  {page.navLabel}
                </NavLink>
              </li>
            ))}
            <li className="hidden lg:block">
              <a href={telHref} className="button whitespace-nowrap">
                <PhoneIcon />
                <span className="sr-only">Call </span>
                {phone}
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
