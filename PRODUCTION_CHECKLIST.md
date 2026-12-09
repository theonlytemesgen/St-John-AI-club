# Production verification checklist

Do not announce the website as live until these checks pass against the actual Supabase project and Vercel deployment.

## Supabase setup
- [ ] Run `supabase/migrations/0001_initial_schema.sql` once in SQL Editor.
- [ ] Confirm all 13 app tables exist and RLS is enabled on every public table.
- [ ] Confirm the public schema and app tables are Data API exposed; table grants and RLS must remain enabled.
- [ ] Confirm all five storage buckets exist with the configured MIME and 8 MB limits.
- [ ] Disable public Auth sign-ups.
- [ ] Create the first Auth user and its `profiles` row with `super_admin`.
- [ ] Set local and production Auth redirect URLs.

## Public website
- [ ] Check sticky navigation and every section anchor on phone, tablet, and desktop.
- [ ] Check empty states with no records.
- [ ] Add a published public research item and confirm it appears; verify draft/private research does not.
- [ ] Add a public project and verify its expandable problem/solution/technology details.
- [ ] Add upcoming and past events and confirm the date split.
- [ ] Add visible team profiles and confirm hidden profiles remain private.
- [ ] Add a published announcement, public resource, public gallery item, and research question.
- [ ] Verify resource search and category filter.
- [ ] Confirm member/project/research/event/news counts match database records.
- [ ] Add a verified `competitions_participated` setting and verify the count.
- [ ] Add verified contact/social settings and confirm the correct links render.

## Authentication and authorization
- [ ] Verify admin login, logout, password recovery, and password reset.
- [ ] Verify unauthenticated users cannot access dashboard pages or server actions.
- [ ] Verify a Content Editor can manage content and review applications.
- [ ] Verify a Content Editor cannot access administrator management, settings, or activity logs.
- [ ] Verify a Content Editor cannot alter `website_settings` by calling the content server action directly.
- [ ] Verify a Super Admin can invite administrators, change roles, and remove accounts.
- [ ] Verify the last Super Admin cannot demote or remove their own account.

## Content and uploads
- [ ] Create, edit, and delete each content type.
- [ ] Confirm changes persist after refresh and appear publicly only when publication/visibility conditions are met.
- [ ] Upload valid JPEG, PNG, WebP, and PDF files to their correct buckets.
- [ ] Confirm mismatched file types, invalid file signatures, and files over 8 MB are rejected.
- [ ] Paste returned storage paths into image/PDF fields and confirm public rendering.

## Membership and privacy
- [ ] Submit a valid membership application and confirm the success state.
- [ ] Confirm duplicate active email submissions are rejected.
- [ ] Confirm rate limiting activates after three attempts per hour for the same IP/email pair.
- [ ] Confirm applications are visible to admins only and never appear in public queries.
- [ ] Search, filter, and update Pending / Under Review / Approved / Rejected statuses.

## Build and deployment
- [ ] Run `npm install` and commit the generated `package-lock.json`.
- [ ] Run `npm run typecheck`, `npm run lint`, and `npm run build`.
- [ ] Set all environment variables in Vercel, keeping `SUPABASE_SERVICE_ROLE_KEY` server-only.
- [ ] Deploy and configure production Supabase Auth URLs.
- [ ] Repeat the authentication, membership, CRUD, and upload checks on the production URL.
- [ ] Review Supabase RLS advisors and project security settings before public launch.
