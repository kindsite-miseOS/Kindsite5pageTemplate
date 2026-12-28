/**
 * Vite plugin that turns siteConfig.ts into the static parts of the site:
 *   1. stops the build if the config has mistakes;
 *   2. writes public/robots.txt and public/sitemap.xml from the page list;
 *   3. writes one HTML file per route with the right title, description,
 *      canonical URL, sharing tags and business schema already in it;
 *   4. writes dist/_headers with the tightest security policy the mode allows.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { siteConfig } from '../src/config/siteConfig.ts'
import { isDatabaseMode, isEmailFormMode, showsAdmin, showsEnquiryForm } from '../src/config/siteMode.ts'
import { validateSiteConfig } from '../src/config/validate.ts'
import { absoluteUrl, getHead } from '../src/lib/seo.ts'
import { mapEnabled } from '../src/lib/site.ts'

const HEAD_BLOCK = /<!--head-->[\s\S]*?<!--\/head-->/

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function renderHead(pathname: string): string {
  const { title, tags } = getHead(pathname)
  const lines = tags.map(({ tag, attrs, content }) => {
    const attributes = Object.entries(attrs)
      .map(([name, value]) => ` ${name}="${escapeHtml(value)}"`)
      .join('')
    return `<${tag} data-head=""${attributes}>${tag === 'script' ? `${content}</script>` : ''}`
  })
  return ['<!--head-->', `<title>${escapeHtml(title)}</title>`, ...lines, '<!--/head-->'].join('\n    ')
}

export function renderSitemap(): string {
  const urls = [...siteConfig.pages.map((page) => page.slug), '/privacy']
    .map((slug) => `  <url><loc>${escapeHtml(absoluteUrl(slug))}</loc></url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

export function renderRobots(): string {
  return `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${absoluteUrl('/sitemap.xml')}\n`
}

const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com'

/** Fills the placeholders in public/_headers with only what this mode needs. */
export function renderHeaders(template: string, browserEnv: Record<string, string>): string {
  const originOf = (url: string | undefined) => (url && URL.canParse(url) ? new URL(url).origin : '')
  const sources = (...origins: (string | false)[]) => origins.filter(Boolean).join(' ')

  return template
    .replace('__SCRIPT_SOURCES__', sources("'self'", showsEnquiryForm && TURNSTILE_ORIGIN))
    .replace(
      '__CONNECT_SOURCES__',
      sources(
        "'self'",
        isDatabaseMode && originOf(browserEnv.VITE_SUPABASE_URL),
        // A relative endpoint such as /api/enquiry is already covered by 'self'.
        isEmailFormMode && originOf(browserEnv.VITE_EMAIL_FORM_ENDPOINT),
      ),
    )
    .replace(
      '__FRAME_SOURCES__',
      sources(showsEnquiryForm && TURNSTILE_ORIGIN, mapEnabled && originOf(siteConfig.map.embedUrl)) || "'none'",
    )
}

/** The browser variables this mode cannot work without. */
function requiredVariables(): string[] {
  if (isDatabaseMode) return ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'VITE_TURNSTILE_SITE_KEY']
  return isEmailFormMode ? ['VITE_EMAIL_FORM_ENDPOINT', 'VITE_TURNSTILE_SITE_KEY'] : []
}

export function kindsitePlugin(browserEnv: Record<string, string>): Plugin {
  let root = ''
  let outDir = ''
  let isBuild = false

  return {
    name: 'kindsite',

    // A build-time constant, so static builds leave out the admin code, the
    // Supabase library and the Supabase settings instead of just hiding them.
    config: () => ({ define: { __DATABASE_MODE__: JSON.stringify(isDatabaseMode) } }),

    configResolved(config) {
      root = config.root
      outDir = resolve(root, config.build.outDir)
      isBuild = config.command === 'build'
    },

    buildStart() {
      const publicDir = join(root, 'public')
      const problems = validateSiteConfig(siteConfig, (path) => existsSync(join(publicDir, path)))
      if (problems.length > 0) {
        this.error(`src/config/siteConfig.ts needs fixing:\n  - ${problems.join('\n  - ')}`)
      }
      if (!isBuild) return

      for (const name of requiredVariables()) {
        if (!browserEnv[name]) this.warn(`${name} is not set, so the enquiry form will say it is not available.`)
      }
      writeFileSync(join(publicDir, 'robots.txt'), renderRobots())
      writeFileSync(join(publicDir, 'sitemap.xml'), renderSitemap())
    },

    transformIndexHtml(html) {
      return html
        .replace(HEAD_BLOCK, () => renderHead('/'))
        .replaceAll('__BUSINESS_NAME__', () => escapeHtml(siteConfig.businessName))
        .replaceAll('__PHONE__', () => escapeHtml(siteConfig.phone))
        .replaceAll('__PHONE_E164__', () => escapeHtml(siteConfig.phoneE164))
        .replaceAll('__FAVICON__', () => escapeHtml(siteConfig.brand.favicon))
        .replaceAll('__THEME_COLOUR__', () => siteConfig.brand.colours.primary)
    },

    closeBundle() {
      if (!isBuild || !existsSync(join(outDir, 'index.html'))) return
      const shell = readFileSync(join(outDir, 'index.html'), 'utf8')
      // "/services" becomes services.html, which Cloudflare Pages and Netlify
      // serve at /services. 404.html gives unknown addresses a real 404 status.
      const routes = [...siteConfig.pages.map((page) => page.slug), '/privacy', ...(showsAdmin ? ['/admin'] : []), '/404']
      for (const route of routes) {
        if (route === '/') continue
        writeFileSync(join(outDir, `${route}.html`), shell.replace(HEAD_BLOCK, () => renderHead(route)))
      }
      const headers = join(outDir, '_headers')
      writeFileSync(headers, renderHeaders(readFileSync(headers, 'utf8'), browserEnv))
    },
  }
}
