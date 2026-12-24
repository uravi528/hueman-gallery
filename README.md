# Hueman · Hetu & Uravi

React, TypeScript, Supabase and Vercel. The public site uses `/`, `/stories/himanee`, `/stories/parampara`, `/book` and `/showcase`. Studio lives at `/studio`. Existing `/g/:slug` and `/p/:publicSlug` routes stay in place.

## Preview and migration

1. Use Node 22.12+ or 24 and run `npm ci`. Copy `.env.example` to `.env.local`. Set **VITE_SUPABASE_URL** and **VITE_SUPABASE_ANON_KEY** to the staging project's URL and anon key. Set **SUPABASE_SERVICE_ROLE_KEY** to that project's server-only service role key. Never give it a VITE prefix or commit it. Configure the same three values in Vercel Preview. Keep untrusted branches away from any environment with privileged secrets.
2. Start with an isolated Supabase project. For a **new empty project only**, run `supabase/schema.sql` first. For an existing project take a database backup and separate Storage snapshot, record gallery and photo counts, bucket settings and policies, and rehearse on a copy. **Never rerun schema.sql on an existing installation**. It creates public read policies.
3. In SQL Editor run `supabase/migration-all.sql`, then run `supabase/studio.sql` once as a single transaction. Next run `supabase/letters.sql` once. If studio.sql was already applied, only run letters.sql. Stop on any error and roll back. Check for extra permissive storage policies on customized projects. Verify legacy thumbnails use gallery-id/thumb-… and originals use gallery-id/… before upgrading. New writes enforce these paths. The migration hashes existing codes in place, keeps slugs and file locations, and makes photos private. Previous raw public Storage URLs will stop working. Brand assets stay public.
4. Disable public sign-ups in Auth, invite staff, set Site URL and allow the exact preview and production `/studio` redirect URLs. Configure Auth rate limits and strong password requirements. Assign each verified photographer by UUID in SQL Editor, then sign out and back in.

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
    || '{"hueman_role":"photographer"}'::jsonb
where id = 'REPLACE_WITH_VERIFIED_STAFF_UUID'::uuid;
```

5. Run `npx vercel dev` for frontend and API together against staging. Plain Vite alone only serves the frontend. In Vercel use the Vite preset, build command `npm run build`, output `dist`, and a supported Node version. Verify the preview before production. Test old links, code entry, upload, preview isolation, downloads, staff permissions and a booking. Compare post-migration counts and paths to the snapshot.
6. **Production requires explicit approval.** Schedule a maintenance window. Back up again, configure production keys, run the approved upgrade, grant roles, then promote the tested build together with the API. The old frontend cannot read private files. If rollback is needed keep traffic paused, restore coordinated database, policy and bucket snapshots plus the prior app, and review privacy before reopening. Hashes cannot be converted back to codes.

## Studio workflow

- Each photographer manages their own galleries. Website content, uploaded films, inquiries, slots and audit history are shared across photographer accounts. No client account is required. Anyone with a gallery link and its optional code shares its notes and favorites. Legacy links and codes may have been exposed under old public policies. Set new strong codes for sensitive galleries. Signed links last 30 minutes. Disabling downloads stops new original URLs, but cannot revoke issued links or prevent copying previews.
- In Galleries, choose a cover and star only approved previews, then enable public sharing. A public cover is visible even when unstarred. In Stories & films select the public slug for each story and homepage. Confirm the supplied editorial draft copy and attach approved media before launch. Upload MP4/WebM directly within the Supabase bucket's configured size and MIME limits or enter an HTTPS film link. Replaced files remain in storage.
- In Availability add local times. Inquiries use each visitor's local timezone. Multiple pending requests are possible. Confirmation locks a time. Close or decline a confirmed request before manually reopening the slot. Contact clients manually from their submitted details. No automated mail or payment processing is configured.
- The API uses Vercel's trusted forwarded IP for fixed ten-minute rate windows. Keep this endpoint behind Vercel. Audit events track database edits and access decisions, without recording codes or signed URLs. Configure operational retention as appropriate.

## Checks

Run `npm run build`, `npm run lint`, `npm test`, `npm run test:browser` and `npm audit`. Set CHROME_PATH to your Chromium executable if different from /usr/bin/chromium. Tests use embedded PostgreSQL with simulated Auth and Storage schemas, mocked API transports and a local mobile browser fixture. Hosted Auth, Storage, email delivery, production-sized galleries and deployment still need staging verification.

## Writing your introduction

In Studio → Website, open **Who we are** to edit the shared introduction. **Hetu’s bio** and **Uravi’s bio** are independent drafts. Write each in your own voice, check Published when ready, and save. Use the public gallery selector to pair a portrait with each profile. The slugs hetu and urav are reserved for these profiles. Existing installations get these controls without rerunning SQL. The old default introductions are replaced on display and become permanent when saved. Custom text is preserved.

The homepage opens with the home cover followed by story covers and other published covers, up to six distinct photos. Swipe or use the arrows to browse. Without covers it shows an amber light effect. Only publish galleries with permission to feature their covers.

## One Hueman gallery

The site renders public selections directly. On Vercel Preview without a server key, the existing publishable configuration can read Himanee’s approved public thumbnails from the pre-upgrade project. This restricted preview offers email contact only. A separate staging database does not contain the live photographs. Use a staging gallery and star approved photos to see that project’s contact sheet. After the approved in-place upgrade, keep the original hostname and Auth identities so links and ownership stay intact. No re-upload is needed. The Client portal accepts full private links from the current site or hueman-gallery.vercel.app and opens each on its issuing host.

## Letters, feedback and downloads

After applying letters.sql on staging, use Galleries → Edit → Client portal to personalize the letter. Save a blank letter to hide it. The downloadable PNG uses a handwritten typeface. A gallery can receive multiple private responses. A separate anonymous quote needs client permission and Studio → Feedback → Publish testimonial. Only the gallery owner can review it. Unpublish from the same screen.

Downloads keep original file bytes. Large ZIP archives stream to disk on browsers that support the file picker. Other browsers need smaller selections under 420 MiB. Use multiple batches below 4 GiB and finish before the signed URLs expire.

## Deliver a gallery

1. Sign in at `/studio` using a provisioned photographer account. Use Email link for first access or password recovery, then Set password. A new Supabase project needs its own invited users and photographer roles.
2. Choose New gallery, fill in the client and shoot details and optionally set an access code of at least eight characters. Store it securely before submitting. In Edit, press Save details to change the name, client, location or date.
3. Upload the logo and watermark in Branding. Enable watermarking in Sharing & access. Upload photos, select the cover and star public previews. The cover becomes public too when you enable Public sneak peek.
4. Copy the private link from Sharing & access and send it privately. Send the code separately. Clients can open the link directly or paste it into `/client`, then enter their code if prompted. They do not need Studio accounts.
5. Codes cannot be retrieved. Replace a forgotten code in Sharing & access. Removing a code makes the gallery accessible to anyone with the private link. Previously issued signed URLs can remain valid for up to 30 minutes.

### Missing photographs on a new staging project

An empty staging database does not contain existing galleries. On Vercel Preview, the npm prebuild step checks the published Himanee sneak peek with Chromium (Node 24 recommended). It records public thumbnail URLs only in an ignored build file. The API uses them only for the published Himanee story without a replacement gallery. The private portal still requires the actual gallery records and storage. Check build logs for the number of photographs. Rebuild after changing the published selection and remove old previews if access needs to be revoked. The bridge stops working when the original storage is private. Production uses its own database and signed URLs. Link each published selection in Studio under Website.

### Studio invitation trouble

A sign-in link cannot create staff accounts. Check Authentication → Users in the project matching the Preview URL variable. If necessary, create the photographer there with a strong password and confirm their identity. Grant the verified UUID the role in step 4 and log in again. Keep public signups off. Password sign-in works without configuring email delivery. Additional inquiry answers appear in the existing Studio message, with no schema change.

## Originals and post suggestions

In a download-enabled client gallery, open a photograph and choose **Save original**. Once the full file is ready, choose **Save or share** on browsers with native file sharing or **Download original**. Check the destination in Photos or Files. The browser cannot verify a camera-roll save. Multiple files still use a ZIP.

In **Studio → Galleries → Edit → Photos**, use **Check for duplicates** when prompted. The check reads matching-size originals and older files with missing size data. It groups identical SHA-256 fingerprints within that gallery. Review cover, favorite and star labels before confirming removal. Re-exports and similar frames can differ. Avoid simultaneous uploads to the same gallery from different tabs because the check runs locally against the loaded gallery.

Portfolio picks prioritize the cover, starred photos and landscape framing. Client picks prioritize favorites and portrait framing. These are suggestions based on metadata. Check permission and the actual crop before publishing. Nothing is posted automatically. No new variables or migrations are needed for these controls.
