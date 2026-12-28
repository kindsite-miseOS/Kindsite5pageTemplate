import { useEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import { DemoBanner } from './DemoBanner.tsx'
import { Footer } from './Footer.tsx'
import { Header } from './Header.tsx'
import { StickyCallBar } from './StickyCallBar.tsx'

export function PublicLayout() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()
  const mainRef = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)

  // After moving to another page, start at the top and put focus on the new
  // content, as a normal page load would. Back and forward keep their position.
  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    mainRef.current?.focus({ preventScroll: true })
    if (navigationType !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, navigationType])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="button fixed top-2 left-2 z-50 -translate-y-24 focus:translate-y-0"
      >
        Skip to content
      </a>
      <DemoBanner />
      <Header />
      <main id="content" ref={mainRef} tabIndex={-1} className="grow">
        <Outlet />
      </main>
      <Footer />
      <StickyCallBar />
    </div>
  )
}
