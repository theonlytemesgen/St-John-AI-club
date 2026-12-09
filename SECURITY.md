# Security notes

- Do not commit `.env.local` or any secret.
- `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS: server-side only, used only by the invitation action.
- Browser code uses only the Supabase anon/publishable key. Database RLS remains mandatory.
- Membership submission runs through a Next.js server action using the server-only service-role client. It validates fields, applies an atomic hourly IP+email rate limit through a SECURITY DEFINER RPC that is executable only by `service_role`, and relies on a partial unique index for active applications. There is no anonymous INSERT policy on `membership_applications` or the rate-limit table.
- Admin authorization is checked server-side and in SQL through `is_admin()` / `is_super_admin()`.
- Public reads are constrained to explicitly published/visible records. All storage buckets are private; the public server generates expiring signed URLs only for media attached to visible records.
- Audit log reads are Super Admin-only. Membership applications and profiles are not publicly readable.
- Review the privacy/consent language with school leadership before collecting student information.
