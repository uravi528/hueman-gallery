# Hueman · Hetu & Urav

React, TypeScript, Supabase and Vercel. The public site uses `/`, `/stories/himanee`, `/stories/parampara`, `/book` and `/showcase`. Studio lives at `/studio`. Existing `/g/:slug` and `/p/:publicSlug` routes stay in place.

## Preview and migration

1. Use Node 22.12+ or 24 and run `npm ci`. Copy `.env.example` to `.env.local`. Set **VITE_SUPABASE_URL** and **VITE_SUPABASE_ANON_KEY** to the staging project's URL and anon key. Set **SUPABASE_SERVICE_ROLE_KEY** to that project's server-only service role key. Never give it a VITE prefix or commit it. Configure the same three values in Vercel Preview. Keep untrusted branches away from any environment with privileged secrets.
2. Start with an isolated Supabase project. For a **new empty project only**, run `supabase/schema.sql` first. For an existing project take a database backup and separate Storage snapshot, record gallery and photo counts, bucket settings and policies, and rehearse on a copy. **Never rerun schema.sql on an existing installation**. It creates public read policies.
3. In SQL Editor run `supabase/migration-all.sql`, then run `supabase/studio.sql` once as a single transaction. Stop on any error and roll back. Check for extra permissive storage policies on customized projects. Verify legacy thumbnails use gallery-id/thumb-… and originals use gallery-id/… before upgrading. New writes enforce these paths. The migration hashes existing codes in place, keeps slugs and file locations, and makes photos private. Previous raw public Storage URLs will stop working. Brand assets stay public.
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
- In Galleries, choose a cover and star only approved previews, then enable public sharing. A public cover is visible even when unstarred. In Website select the public slug for each story and homepage. Confirm the supplied editorial draft copy and attach approved media before launch. Upload MP4/WebM directly within the Supabase bucket's configured size and MIME limits or enter an HTTPS film link. Replaced files remain in storage.
- In Availability add local times. Inquiries use each visitor's local timezone. Multiple pending requests are possible. Confirmation locks a time. Close or decline a confirmed request before manually reopening the slot. Contact clients manually from their submitted details. No automated mail or payment processing is configured.
- The API uses Vercel's trusted forwarded IP for fixed ten-minute rate windows. Keep this endpoint behind Vercel. Audit events track database edits and access decisions, without recording codes or signed URLs. Configure operational retention as appropriate.

## Checks

Run `npm run build`, `npm run lint`, `npm test`, `npm run test:browser` and `npm audit`. Set CHROME_PATH to your Chromium executable if different from /usr/bin/chromium. Tests use embedded PostgreSQL with simulated Auth and Storage schemas, mocked API transports and a local mobile browser fixture. Hosted Auth, Storage, email delivery, production-sized galleries and deployment still need staging verification.

## Writing your introduction

In Studio → Website, open **Who we are** to edit the shared introduction. **Hetu’s bio** and **Urav’s bio** are independent drafts. Write each in your own voice, check Published when ready, and save. Use the public gallery selector to pair a portrait with each profile. The slugs hetu and urav are reserved for these profiles. Existing installations get these controls without rerunning SQL. The old default introductions are replaced on display and become permanent when saved. Custom text is preserved.

The homepage opens with the home cover followed by story covers and other published covers, up to six distinct photos. Swipe or use the arrows to browse. Without covers it shows an amber light effect. Only publish galleries with permission to feature their covers.

## Original Hueman galleries

During staging, use **Photographer Studio → Manage original galleries** to edit on the original host with the existing photographer account. The new Studio lists galleries in its configured Supabase project for the signed-in owner. It does not copy private photos, codes or accounts across databases. **Client portal** accepts private links from the current site or hueman-gallery.vercel.app and opens them on their original host. A bare gallery ID from the end of the link uses the current host. Access codes are entered only on the gallery page.

Himanee’s story uses the existing public preview on the original host until a matching published gallery exists locally. Setting another public slug in Website overrides this connection. Unpublish the story to remove it from the journal. The optional print tones affect display only. After the approved in-place production migration, keep the original hostname and photographer Auth identities so existing links and ownership continue to work.
