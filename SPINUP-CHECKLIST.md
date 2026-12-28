# Starting a new client site

Do the shared steps, then follow **one** path. The [README](README.md) has the commands and detail.

## Shared steps

- [ ] 1. Confirm the dedicated Kindsite Lovable account is opted out of AI training.
- [ ] 2. Copy the template into a new repo in the dedicated Kindsite GitHub account, and a new project in the dedicated Kindsite Lovable account. No shared repo, fork or sync with MiseOS, Parlour or Traylora. **Make the client's repo private.**
- [ ] 3. Decide whether this client needs the database and the `/admin` enquiry view. If not, use the static path.

## Static path (about 10 to 15 minutes)

- [ ] 1. In `src/config/siteConfig.ts`, set `siteMode: 'static'` and choose `contactMode: 'direct-only'` or `'email-form'`.
- [ ] 2. Skip Supabase completely. No project, migration, Edge Function or admin login.
- [ ] 3. Fill in `src/config/siteConfig.ts` from the client's questionnaire (Sections A to E) and add their logo, photos, favicon and sharing image. Set `isDemo` to `false`.
- [ ] 4. Set the 5 page titles and slugs from questionnaire C14.
- [ ] 5. **`email-form` only:**
  - [ ] Create the Cloudflare Turnstile widget for the client's domain only.
  - [ ] Deploy the email-form endpoint and set its secrets, including `ENQUIRY_ALERT_TO` from questionnaire D39.
  - [ ] Set `VITE_TURNSTILE_SITE_KEY` and `VITE_EMAIL_FORM_ENDPOINT`.
  - [ ] Add a Cloudflare rate limiting rule for the endpoint.
  - [ ] Tell the client to keep enquiry emails for as long as the privacy notice says, then delete them.
- [ ] 6. **`direct-only` only:** check the phone, WhatsApp and email links work.
- [ ] 7. Fill in the privacy notice details and version for the chosen contact mode, and get Saul's sign-off. For `email-form`, Saul confirms the email-only wording. `PRIVACY_NOTICE_VERSION` must match `privacy.version`.
- [ ] 8. Test:
  - [ ] `/admin` shows the 404 page.
  - [ ] The site works with no Supabase variables set.
  - [ ] **`email-form` only:** Turnstile, the tickbox error, the email arriving with the four privacy notice fields in its footer, and the error shown if sending fails.
- [ ] 9. Run `npm run build` and `npm run typecheck`.
- [ ] 10. Check the security headers on the live address.
- [ ] 11. Before go-live, wait for both verdicts:
  - [ ] Hack Sparrow's security review: form spam and abuse where there is a form, the email-form endpoint, headers.
  - [ ] Saul Goodbread's legal sign-off.

## Database path (about 25 minutes)

- [ ] 1. In `src/config/siteConfig.ts`, set `siteMode: 'database'`.
- [ ] 2. Create a new Supabase project for this client only: London `eu-west-2`, spend cap on. Switch off public sign-up.
- [ ] 3. Run the migration and deploy `submit-enquiry`.
- [ ] 4. Create the Cloudflare Turnstile widget for the client's domain only, and set the site key and secret.
- [ ] 5. Set the browser variables and Edge Function secrets, including `ENQUIRY_ALERT_TO` from questionnaire D39.
- [ ] 6. Fill in `src/config/siteConfig.ts` from the client's questionnaire (Sections A to E) and add their logo, photos, favicon and sharing image. Set `isDemo` to `false`, which removes the demo banner.
- [ ] 7. Set the 5 page titles and slugs from questionnaire C14.
- [ ] 8. Fill in the privacy notice details and version, and get Saul's sign-off on the notice. `PRIVACY_NOTICE_VERSION` must match `privacy.version`.
- [ ] 9. Create the client's admin login and add it to `admin_users`.
- [ ] 10. Test end to end:
  - [ ] Form with Turnstile, and the tickbox error
  - [ ] Saved enquiry with the four privacy fields, and the email alert
  - [ ] Admin sign-in, status change, note and CSV export
  - [ ] Tap-to-call, WhatsApp, mobile layout and the 404 page
- [ ] 11. Run `npm run build` and `npm run typecheck`.
- [ ] 12. Check the security headers on the live address.
- [ ] 13. Set a reminder to delete old enquiries, as the privacy notice promises.
- [ ] 14. Before go-live, wait for both verdicts:
  - [ ] Hack Sparrow's security review: RLS, per-client isolation, form spam and abuse, headers.
  - [ ] Saul Goodbread's legal sign-off.
