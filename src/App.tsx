import { lazy, type ReactNode, Suspense, useLayoutEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { PublicLayout } from './components/PublicLayout.tsx'
import { siteConfig } from './config/siteConfig.ts'
import type { SitePage } from './config/types.ts'
import { applyHead } from './lib/seo.ts'
import { AboutPage } from './pages/AboutPage.tsx'
import { ContactPage } from './pages/ContactPage.tsx'
import { GalleryPage } from './pages/GalleryPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { NotFoundPage } from './pages/NotFoundPage.tsx'
import { PrivacyPage } from './pages/PrivacyPage.tsx'
import { ServicesPage } from './pages/ServicesPage.tsx'

// Downloaded only at /admin. __DATABASE_MODE__ is fixed at build time, so static
// builds drop this import and contain no admin or Supabase code at all.
const AdminPage = __DATABASE_MODE__ ? lazy(() => import('./admin/AdminPage.tsx')) : null

function renderPage(page: SitePage): ReactNode {
  switch (page.key) {
    case 'home':
      return <HomePage page={page} />
    case 'services':
      return <ServicesPage page={page} />
    case 'about':
      return <AboutPage page={page} />
    case 'gallery':
      return <GalleryPage page={page} />
    case 'contact':
      return <ContactPage page={page} />
  }
}

export function App() {
  const { pathname } = useLocation()
  useLayoutEffect(() => applyHead(pathname), [pathname])

  return (
    <Routes>
      <Route element={<PublicLayout />}>
        {siteConfig.pages.map((page) => (
          <Route key={page.slug} path={page.slug} element={renderPage(page)} />
        ))}
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      {/* With no database there is no /admin, so it falls through to the 404 page. */}
      {AdminPage && (
        <Route
          path="/admin"
          element={
            <Suspense fallback={<main className="wrap py-16">Loading…</main>}>
              <AdminPage />
            </Suspense>
          }
        />
      )}
    </Routes>
  )
}
