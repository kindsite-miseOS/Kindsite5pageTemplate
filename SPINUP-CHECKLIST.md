# Starting a new client site

Do the shared steps, follow **one** path, then complete the [mandatory go-live checks](#mandatory-go-live-checks). The [README](README.md) has the commands and detail.

## Shared steps

- [ ] 1. Confirm the dedicated Kindsite Lovable account is opted out of AI training.
- [ ] 2. Copy the template into a new repo in the dedicated Kindsite GitHub account, and a new project in the dedicated Kindsite Lovable account. No shared repo, fork or sync with MiseOS, Parlour or Traylora. **Make the client's repo private.**
- [ ] 3. Decide whether this client needs the database and the `/admin` enquiry view. If not, use the static path.

## Static path (about 10 to 15 minutes)

- [ ] 1. In `src/config/siteConfig.ts`, set `siteMode: 'static'` and choose `contactMode: 'direct-only'` or `'email-form'`.
- [ ] 2. Skip Supabase completely. No project, migration, Edge Function or admin login.
- [ ] 3. Fill in `src/config/siteConfig.ts` from the client's questionnaire (Sections A to E) and add their logo, photos, favicon and sharing image. Set `isDemo` to `false`. Fill in `businessType` and the trading details it needs. For a partnership, ask Saul first.
- [ ] 4. Set the 5 page titles and slugs from questionnaire C14.
- [ ] 5. **`email-form` only:**
  - [ ] Create the Cloudflare Turnstile widget for the client's domain only.
  - [ ] Deploy the email-form endpoint and set its secrets, including `ENQUIRY_ALERT_TO` from questionnaire D39.
  - [ ] Set `VITE_TURNSTILE_SITE_KEY` and `VITE_EMAIL_FORM_ENDPOINT`.
  - [ ] **Mandatory:** create and test the Cloudflare WAF rate limiting rule on `POST /api/enquiry`, and record it in the mandatory go-live checks.
  - [ ] Tell the client that keeping and deleting enquiry emails is entirely their job: keep them for as long as the privacy notice says, then delete them and any copies.
- [ ] 6. **`direct-only` only:** check the phone, WhatsApp and email links work.
- [ ] 7. Fill in the privacy notice details and version for the chosen contact mode, and get Saul's sign-off. For `email-form`, Saul confirms the email-only wording. `PRIVACY_NOTICE_VERSION` must match `privacy.version`.
- [ ] 8. Test:
  - [ ] `/admin` shows the 404 page.
  - [ ] The site works with no Supabase variables set.
  - [ ] **`email-form` only:** Turnstile, the tickbox error, the email arriving with the four privacy notice fields in its footer, and the error shown if sending fails.
- [ ] 9. Run `npm run build`, `npm run typecheck` and `npm run check:static-build`. Never set `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` for a static client.
- [ ] 10. Complete the [mandatory go-live checks](#mandatory-go-live-checks).
- [ ] 11. Before go-live, wait for both verdicts:
  - [ ] Hack Sparrow's security review: form spam and abuse where there is a form, the email-form endpoint, headers.
  - [ ] Saul Goodbread's legal sign-off.

## Database path (about 25 minutes)

- [ ] 1. In `src/config/siteConfig.ts`, set `siteMode: 'database'`.
- [ ] 2. Create a new Supabase project for this client only: London `eu-west-2`, spend cap on. Switch off public sign-up.
- [ ] 3. Run the migration, run `supabase/tests/rls_check.sql`, and deploy `submit-enquiry`.
- [ ] 4. Create the Cloudflare Turnstile widget for the client's domain only, and set the site key and secret.
- [ ] 5. Set the browser variables and Edge Function secrets, including `ENQUIRY_ALERT_TO` from questionnaire D39.
- [ ] 6. Fill in `src/config/siteConfig.ts` from the client's questionnaire (Sections A to E) and add their logo, photos, favicon and sharing image. Set `isDemo` to `false`, which removes the demo banner. Fill in `businessType` and the trading details it needs. For a partnership, ask Saul first.
- [ ] 7. Set the 5 page titles and slugs from questionnaire C14.
- [ ] 8. Fill in the privacy notice details and version, and get Saul's sign-off on the notice. `PRIVACY_NOTICE_VERSION` must match `privacy.version`.
- [ ] 9. Create the client's admin login with **Create new user**, not **Invite**, and add it to `admin_users`.
- [ ] 10. Test end to end:
  - [ ] Form with Turnstile, and the tickbox error
  - [ ] Saved enquiry with the four privacy fields, and the email alert
  - [ ] Admin sign-in, status change, note and CSV export
  - [ ] Tap-to-call, WhatsApp, mobile layout and the 404 page
- [ ] 11. Run `npm run build` and `npm run typecheck`.
- [ ] 12. Complete the [mandatory go-live checks](#mandatory-go-live-checks).
- [ ] 13. Add the client to the [monthly Care checklist](#monthly-care-checklist), and tell them to delete old alert emails and CSV exports themselves.
- [ ] 14. Before go-live, wait for both verdicts:
  - [ ] Hack Sparrow's security review: RLS, per-client isolation, form spam and abuse, headers.
  - [ ] Saul Goodbread's legal sign-off.

## Mandatory go-live checks

**These must be ticked and recorded before any client site goes live.** Keep the completed copy in the client's own private repo or file. Never write passwords or keys here.

| | |
|---|---|
| Client | |
| Domain | |
| Mode | |
| Commit | |
| Checked by, and date | |

### Every client

- [ ] **The client's GitHub repo is private.** Checked in **Settings**, then **General**.
- [ ] **Live security headers match `dist/_headers`** on the real domain, in every mode:

  ```sh
  curl -sI https://CLIENT-DOMAIN/
  ```

  If any are missing, which is possible on Lovable hosting, add them with a Cloudflare Response Header Transform Rule and check again.

  | Date | Result | Transform Rule needed? |
  |---|---|---|
  | | | |

### `email-form` clients

- [ ] **The Cloudflare WAF rate limiting rule on `POST /api/enquiry` exists and has been tested.** The limits in the code are kept separately by each copy of the Worker and reset when it restarts, so without this rule only Turnstile limits how many emails can be sent.

  | Rule name | Limit | Test date | Test result |
  |---|---|---|---|
  | | | | |

  The rule only covers the client's own domain. Also confirm that the endpoint cannot be reached on a `*.pages.dev` or `*.workers.dev` address (see the README).

  To test it, send more requests than the limit from one connection and confirm that Cloudflare starts blocking them.

### Static clients (`email-form` and `direct-only`)

- [ ] `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are **not** set where the site is built.
- [ ] `npm run check:static-build` passes.

### Database clients

- [ ] `supabase/tests/rls_check.sql` has been run on the client's own project and passed.

  | Date | Result |
  |---|---|
  | | |

- [ ] **Allow new users to sign up** is **off** in Supabase Auth, and in Lovable Cloud if the backend is managed there.
- [ ] Admin logins were made with **Authentication**, **Users**, **Add user**, **Create new user**. Not **Invite**: an invitation needs a page for choosing a password, and the template does not have one.

## Monthly Care checklist

For each **database** client on Care:

- [ ] Delete enquiries older than the client's privacy notice allows. Run this in their Supabase SQL editor, changing `12` if their notice gives a different number of months:

  ```sql
  delete from public.enquiries where created_at < now() - interval '12 months';
  ```

- [ ] Log the run. **Every run must be logged:**

  | Date | Client | Rows deleted | Run by |
  |---|---|---|---|
  | | | | |

What this does not cover:

- **Emails and exports.** The command clears Supabase rows only. The client must also delete old enquiry alert emails and any CSV exports from their own inbox and devices.
- **`email-form` clients.** Deleting old enquiry emails is entirely the client's job.
- **Clients who leave Care.** Ongoing deletion becomes the client's responsibility.
- **Backups.** How long Supabase keeps deleted rows in its backups is unverified.
