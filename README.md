# Kindsite Standard 5-page template

The reusable website template for **Kindsite, by MiseOS**, the client website build and hosting service run by Mise-OS Limited. Each Standard client site is a copy of this template with one config file and the images changed.

It arrives filled with a fictional business, Example Plumbing Co., so it works as a demo straight away.

To start a client site, follow [SPINUP-CHECKLIST.md](SPINUP-CHECKLIST.md).

> **Before any client site goes live**, wait for both verdicts:
>
> 1. **Hack Sparrow's** security review
> 2. **Saul Goodbread's** legal sign-off, including the privacy notice
>
> Then complete the [mandatory go-live checks](SPINUP-CHECKLIST.md#mandatory-go-live-checks). **Every real client repo must be private.**

## What a site includes

- **Exactly 5 public pages**: Home, Services, About, Our work and Contact. Titles, menu labels and addresses can all be changed.
- **`/privacy`**: the client's privacy notice.
- **`/admin`**: the client's enquiry view, only when the database is switched on.
- A friendly 404 page.

There is no booking, payments, blog, analytics, cookie banner or public account area. Those are paid extras or belong to higher tiers.

## Choosing a mode

Two settings in `src/config/siteConfig.ts` decide how enquiries work. Change them and rebuild.

| | `siteMode: 'database'` (default) | `siteMode: 'static'`<br>`contactMode: 'email-form'` | `siteMode: 'static'`<br>`contactMode: 'direct-only'` |
|---|---|---|---|
| Contact page | Enquiry form | The same enquiry form | Call, WhatsApp and email cards, no form |
| Enquiries go to | The client's Supabase project, plus an email alert | The client's inbox only | Nowhere: people contact the client directly |
| `/admin` | Sign-in, statuses, notes, CSV export | 404 page | 404 page |
| Needs | Supabase, Turnstile, email provider | Turnstile, Cloudflare endpoint, email provider | Nothing |
| If the email fails | Visitor sees success, because the enquiry is saved | Visitor sees an error and keeps what they typed | Not applicable |

`contactMode` is ignored in database mode. The mode checks live in `src/config/siteMode.ts`. The database files stay in every copy, so a static site can be switched to a database later.

Static builds contain no admin code, Supabase library or Supabase settings. `npm run check:static-build` proves it by building every mode and searching the result. **Never set `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` for a static client.** The build would leave them out, but they have no reason to be there.

## Trading details

UK businesses must show certain details on their website. Set `businessType` in `siteConfig.ts`, then the fields it needs. A live build stops if any are missing.

| `businessType` | Also needs | Shown in the footer and `/privacy` |
|---|---|---|
| `limited-company` | `registeredName`, `placeOfRegistration`, `privacy.companyNumber`, `privacy.address` (the registered office) | Where it is registered, its company number and registered office |
| `sole-trader` | `proprietorName`, `privacy.address` | Whose trading name it is. The footer also shows the address |
| `partnership` | `privacy.address` | No legal sentence. The footer shows the business name and address |

Every type also needs a business name and contact email. **Saul has not supplied a sentence for partnerships, so ask him before building a site for one.**

`privacy.address` always appears in the footer, because the law says it must be easy to find. `showAddress` still decides whether the Contact page shows the trading address.

## Folder structure

| Path | What it is |
|---|---|
| `src/config/siteConfig.ts` | **The one file to edit per client** |
| `src/config/validate.ts` | Build-time checks on that file |
| `src/config/siteMode.ts` | What each mode switches on |
| `src/lib/trading.ts` | The legal trading details line |
| `src/pages/`, `src/components/` | The five page layouts and shared parts |
| `src/admin/` | The `/admin` enquiry view, downloaded only at `/admin` |
| `public/images/` | Logo, photos and the social sharing image |
| `public/_headers` | Security headers template |
| `public/robots.txt`, `public/sitemap.xml` | Rewritten by every build. Do not edit |
| `build/kindsitePlugin.ts` | Writes the page HTML, sitemap and headers at build time |
| `supabase/migrations/` | The database, access rules and rate limiting |
| `supabase/functions/submit-enquiry/` | Enquiry endpoint for database mode |
| `supabase/functions/_shared/` | Checks and email shared by both endpoints and the form |
| `functions/api/enquiry.ts` | Enquiry endpoint for `email-form` mode |
| `supabase/tests/rls_check.sql` | Proves who can and cannot read enquiries |
| `tests/` | Automated tests |

## Working on it locally

Needs Node.js 22 or later.

```sh
npm install
npm run dev        # start the site
npm run build      # typecheck, then build into dist/
npm run typecheck  # the same as npx tsc --noEmit
npm run lint
npm test           # includes the static build check
npm run check:static-build
```

The site runs with no environment variables. The form then says it is not available, which is expected.

To try the form locally, put the variables below in `.env.local`, which is never committed. Use a real Turnstile widget with `localhost` added to its hostnames, and add your local address, such as `http://localhost:5173`, to `ALLOWED_ORIGINS`.

**Cloudflare's test keys cannot send an enquiry.** The server only accepts a Turnstile token issued on one of the `ALLOWED_ORIGINS` hosts for the `enquiry` action. The [test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) return a fixed hostname, `example.com`, and may leave out the action, so they are refused. There is deliberately no setting to switch this off. For automated end-to-end tests, fake Cloudflare's `siteverify` reply, as `tests/endpoints.test.ts` does.

The build stops with a plain-English list if the config has a mistake: not exactly 5 pages, an unknown mode, missing alt text, a missing image, poor colour contrast, demo text left in when `isDemo` is `false`, or missing trading details on a live site.

## Environment variables

**Browser variables.** Set these where the site is hosted, then rebuild. They are safe to expose.

| Name | Database | `email-form` | `direct-only` |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Yes | | |
| `VITE_SUPABASE_ANON_KEY` (publishable key) | Yes | | |
| `VITE_TURNSTILE_SITE_KEY` | Yes | Yes | |
| `VITE_EMAIL_FORM_ENDPOINT` | | Yes | |

**Server secrets.** Never put these in the repo, in a `VITE_` variable or in `siteConfig.ts`.

| Name | Database: Edge Function | `email-form`: endpoint | Notes |
|---|---|---|---|
| `TURNSTILE_SECRET_KEY` | Yes | Yes | |
| `ENQUIRY_ALERT_TO` | Yes | Yes | Questionnaire D39 |
| `ENQUIRY_ALERT_FROM` | Yes | Yes | An address on a domain verified with the email provider |
| `RESEND_API_KEY` | Yes | Yes | |
| `ALLOWED_ORIGINS` | Yes | Yes | For example `https://client.co.uk,https://www.client.co.uk` |
| `PRIVACY_NOTICE_VERSION` | Yes | Yes | Must equal `privacy.version` in the config |
| `RATE_LIMIT_SALT` | Yes | | A long random string: `openssl rand -hex 32` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Provided | | Supabase adds these itself |

Supabase is retiring the old `service_role` key in early 2027. The function already prefers the newer `SUPABASE_SECRET_KEYS`, which Supabase also provides, so there is nothing to do.

**If the privacy notice version does not match, every enquiry is refused.** Change `privacy.version` and `PRIVACY_NOTICE_VERSION` together.

## Database mode: setting up Supabase

One project per client, in London (`eu-west-2`), with the spend cap on. Never share a project between clients.

```sh
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
npx supabase secrets set --env-file supabase/functions/.env
npx supabase functions deploy submit-enquiry
```

`supabase/functions/.env` holds the server secrets as `NAME=value` lines. Git ignores it. Delete it once the secrets are set.

`supabase/config.toml` turns off Supabase's own token check for this function, because visitors have no account. The function protects itself with the origin check, rate limits and Turnstile.

To check the access rules, paste `supabase/tests/rls_check.sql` into the Supabase SQL editor and run it. It should finish without an error. It undoes everything it does.

### Switch off public sign-up

In Supabase, open **Authentication**, then **Sign In / Providers**, and turn off **Allow new users to sign up**. Leave the **Email** provider itself on, or nobody can sign in. If the backend is managed in Lovable Cloud, switch sign-up off there too.

Someone who did manage to sign up would still see nothing, because access depends on the `admin_users` table.

### Create the client's login

1. In Supabase, open **Authentication**, then **Users**, then **Add user**, then **Create new user**. Set a strong password and tick **Auto Confirm User**.
2. In the SQL editor, run:

   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users where email = 'client@example.co.uk';
   ```

3. Give the client the password securely.

Use **Create new user**, not **Invite**. An invitation needs a page for choosing a password, and this template does not have one. If the client forgets their password, set a new one in the dashboard.

**Clients never get Lovable, Supabase or GitHub logins.** `/admin` is the only thing they sign in to.

### Deleting old enquiries

The privacy notice promises to delete enquiries after `privacy.retentionMonths`, which is 12 by default. Nothing does this automatically, and clients cannot delete enquiries in `/admin`.

**Kindsite runs this every month for each database client on Care, and logs each run.** Change `12` if the client's notice gives a different number:

```sql
delete from public.enquiries where created_at < now() - interval '12 months';
```

The log is in [SPINUP-CHECKLIST.md](SPINUP-CHECKLIST.md#monthly-care-checklist).

- **This clears Supabase only.** The client must also delete old enquiry alert emails and any CSV exports from their own inbox and devices.
- **If a client leaves Care**, deleting old enquiries becomes their responsibility.
- **Supabase backups are unverified.** Deleted enquiries may stay in backups for a while, and we have not confirmed how long.

## Email-form mode: deploying the endpoint

The endpoint is `functions/api/enquiry.ts`. It stores nothing. Each email ends with a privacy notice record holding the four acknowledgement fields, set by the server.

- **Saul Goodbread should confirm the email-only privacy notice wording before `email-form` is used on a live client.**
- **Keeping and deleting these emails is entirely the client's job.** The inbox holds the only record. They must keep each email for as long as their privacy notice says, then delete it and any copies within that time. Kindsite cannot do this for them.

**On Cloudflare Pages:** build command `npm run build`, output folder `dist`. Cloudflare publishes the endpoint at `/api/enquiry` by itself. Add the server secrets under **Settings**, then **Variables and Secrets**, and set `VITE_EMAIL_FORM_ENDPOINT=/api/enquiry`.

**On any other host, such as Lovable:** deploy the same file as its own Cloudflare Worker.

```sh
npx wrangler deploy functions/api/enquiry.ts --name CLIENT-enquiry --compatibility-date 2026-12-01
npx wrangler secret put TURNSTILE_SECRET_KEY --name CLIENT-enquiry
```

Repeat the second command for each server secret, then set `VITE_EMAIL_FORM_ENDPOINT` to the Worker's full `https://` address and rebuild.

**A Cloudflare WAF rate limiting rule on `POST /api/enquiry` is mandatory for every `email-form` client.** The limits in the code (5 per visitor every 10 minutes, each token once, 60 an hour for the site) are best effort. Each running copy of the Worker keeps its own count in memory and forgets it when it restarts. Without the rule, only Turnstile limits how many emails can be sent.

Create the rule in Cloudflare under the client's domain, for `POST` requests to the endpoint, such as 5 a minute from one IP address. What you can set depends on the Cloudflare plan. Test it, then record its name, limit and test result in the [mandatory go-live checks](SPINUP-CHECKLIST.md#mandatory-go-live-checks). WAF rules only work on a domain that Cloudflare manages for the client, so use an address on that domain for the endpoint. Cloudflare's own `*.pages.dev` and `*.workers.dev` addresses are not covered by the rule: switch off `workers.dev` for a standalone Worker, and redirect the `*.pages.dev` address to the client's domain.

On Cloudflare Pages the endpoint is also published in the other two modes. Its secrets are not set there, so it refuses every request.

## Hosting

The build writes a separate HTML file for each page, with its own title, description and sharing tags, plus `404.html`. Cloudflare Pages and Netlify serve these at clean addresses such as `/services`, and unknown addresses get a real 404 status.

Some hosts, possibly including Lovable, send every address to the home page file instead. The site still works, because the browser corrects the page and its tags, but unknown addresses may return a 200 status.

## Security headers

`public/_headers` works on Cloudflare Pages and Netlify. **Jack must check which host applies it.** Lovable hosting may ignore the file. If so, add the same headers with a Cloudflare Response Header Transform Rule on the client's domain, copied from `dist/_headers` after a build.

**Checking the live headers is mandatory for every client, in every mode.** Compare them with `dist/_headers` and record the result:

```sh
curl -sI https://CLIENT-DOMAIN/
```

Every mode sends these:

```
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
Strict-Transport-Security: max-age=31536000
```

The build also writes the tightest `Content-Security-Policy` for the mode. It starts from `default-src 'none'` and always includes `frame-ancestors 'none'`. These parts change:

| | Database | `email-form` | `direct-only` |
|---|---|---|---|
| `script-src` | `'self'` and Turnstile | `'self'` and Turnstile | `'self'` |
| `connect-src` | `'self'` and the Supabase project | `'self'`, and the endpoint if it is on another domain | `'self'` |
| `frame-src` | Turnstile | Turnstile | `'none'` |

Turnstile is `https://challenges.cloudflare.com`. The map provider is added to `frame-src` only when the map is on.

## The map

`features.map` is off by default. When it is on, visitors see a "Show map" button and nothing loads from the map company until they press it. **A map embed is a third-party service, so Saul should confirm the privacy notice wording before a client site turns it on.**

The approved wording covers OpenStreetMap only. A live build stops if `map.provider` is anything else. Google Maps would need new wording from Saul that names Google LLC and covers the transfer to the US.

## Privacy

- Much of the privacy notice, the footer trading line and the map text is Saul's exact wording. Ask him before changing any of it.
- The notice names Mise-OS Limited (Kindsite) for hosting and support, and Resend for enquiry emails. Set `privacy.providers.hostingPlatform` once the platform is known.
- No tracking, analytics or advertising scripts, and no cookies set by the site.
- No font services. Text uses the visitor's own system fonts.
- Nothing is stored on the visitor's device, except the sign-in session at `/admin`.
- The tickbox is an acknowledgement, not consent. Its wording is fixed in `supabase/functions/_shared/enquiryRules.ts` and logged with every enquiry.

## Colour contrast

The build measures every text and background pair and stops if any is below WCAG AA (4.5:1). The demo palette:

| Pair | Contrast |
|---|---|
| Text on background | 15.6:1 |
| Text on surface | 13.9:1 |
| Muted text on background | 6.8:1 |
| Muted text on surface | 6.1:1 |
| Primary on background | 9.5:1 |
| Primary on surface | 8.5:1 |
| Accent on background | 5.8:1 |
| Accent on surface | 5.2:1 |
| Button text on primary | 9.5:1 |
| Button text on secondary (footer) | 14.2:1 |
