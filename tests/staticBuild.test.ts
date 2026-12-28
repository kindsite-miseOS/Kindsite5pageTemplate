/**
 * Builds the site in every mode and looks inside the result. Static builds must
 * hold no admin or Supabase code, and no Supabase settings even when they are
 * set where the site is built.
 *
 * It works on a temporary copy with the mode swapped, so it passes or fails on
 * the code alone, whatever mode the client's own config uses.
 */
import { execFile } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { afterAll, describe, expect, it } from 'vitest'

const ROOT = resolve(import.meta.dirname, '..')
const COPIED = ['build', 'functions', 'public', 'src', 'supabase', 'index.html', 'package.json', 'tsconfig.json', 'vite.config.ts']
const DUMMY_URL = 'https://dummy-project-for-build-check.supabase.co'
const DUMMY_KEY = 'dummy-anon-key-for-build-check'
const ADMIN_AND_SUPABASE_MARKERS = ['supabase-js', 'GoTrueClient', 'auth/v1', 'is_admin', 'admin-password', 'signInWithPassword']

const folders: string[] = []
afterAll(() => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true })))

interface Output {
  names: string[]
  /** Everything in dist/ that is text, joined together. */
  text: string
}

async function buildSite(siteMode: string, contactMode: string): Promise<Output> {
  const folder = mkdtempSync(join(tmpdir(), 'kindsite-build-check-'))
  folders.push(folder)
  for (const name of COPIED) cpSync(join(ROOT, name), join(folder, name), { recursive: true })
  symlinkSync(join(ROOT, 'node_modules'), join(folder, 'node_modules'), 'dir')

  // Wrap the client's config, changing the mode. isDemo skips the checks that
  // only matter for going live, so a half-finished config can still be tested.
  renameSync(join(folder, 'src/config/siteConfig.ts'), join(folder, 'src/config/clientConfig.ts'))
  writeFileSync(
    join(folder, 'src/config/siteConfig.ts'),
    `import { siteConfig as client } from './clientConfig.ts'
import type { SiteConfig } from './types.ts'
export type { SiteConfig } from './types.ts'
export const siteConfig: SiteConfig = {
  ...client,
  isDemo: true,
  siteMode: '${siteMode}',
  contactMode: '${contactMode}',
  pages: client.pages.map((page) =>
    page.key === 'contact' ? { ...page, sections: { ...page.sections, form: true } } : page,
  ),
}
`,
  )

  await promisify(execFile)(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js'), 'build'], {
    cwd: folder,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      VITE_SUPABASE_URL: DUMMY_URL,
      VITE_SUPABASE_ANON_KEY: DUMMY_KEY,
      VITE_TURNSTILE_SITE_KEY: 'dummy-site-key',
      VITE_EMAIL_FORM_ENDPOINT: '/api/enquiry',
    },
  })

  const dist = join(folder, 'dist')
  const names = readdirSync(dist, { recursive: true, encoding: 'utf8' })
  const text = names
    .filter((name) => /(\.(js|css|html|xml|txt|map)|_headers)$/.test(name))
    .map((name) => readFileSync(join(dist, name), 'utf8'))
    .join('\n')
  return { names, text }
}

describe.concurrent('built output', { timeout: 60_000 }, () => {
  it.each(['email-form', 'direct-only'])('static %s has no admin or Supabase code or settings', async (contactMode) => {
    const { names, text } = await buildSite('static', contactMode)
    expect(names.filter((name) => /admin|supabase/i.test(name))).toEqual([])
    expect(names.filter((name) => name.startsWith('assets') && name.endsWith('.js'))).toHaveLength(1)
    for (const marker of [...ADMIN_AND_SUPABASE_MARKERS, DUMMY_URL, DUMMY_KEY]) {
      expect(text.includes(marker), `dist contains "${marker}"`).toBe(false)
    }
  })

  // Also proves the markers above are the right ones to look for.
  it('database still has the admin code, in its own file', async () => {
    const { names, text } = await buildSite('database', 'email-form')
    expect(names.filter((name) => /AdminPage-.*\.js$/.test(name))).toHaveLength(1)
    expect(names).toContain('admin.html')
    for (const marker of [...ADMIN_AND_SUPABASE_MARKERS, DUMMY_URL, DUMMY_KEY]) {
      expect(text.includes(marker), `dist is missing "${marker}"`).toBe(true)
    }
  })
})
