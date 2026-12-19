# Security notes

- Never commit `.env.local`, service-role keys, access tokens, or other secrets.
- `SUPABASE_SERVICE_ROLE_KEY` bypasses row-level security. It is server-only and must never use a `NEXT_PUBLIC_` prefix.
- Browser code uses only the Supabase anon/publishable key. Database RLS remains mandatory.
- Membership, project, research, contact, and administrator-access submissions are validated server-side and rate-limited through database-backed atomic functions.
- Chatbot rate limiting is stored in Supabase using a one-way SHA-256 network-identifier key; the raw question text is not stored by the rate limiter.
- Admin authorization is checked server-side and in SQL through role-aware checks. Review RPCs verify the administrator identity and update the submission and corresponding public record in one database transaction.
- Project and research publication records are linked to their originating submission by dedicated foreign keys. Do not replace these links with title-based matching.
- Public reads are limited to explicitly published/visible records. Storage buckets are private; public pages receive expiring signed URLs only for media attached to visible records.
- Audit log reads and administrator management are Super Admin-only. Membership applications, research submissions, project submissions, contact messages, and profiles are not publicly readable.
- Keep student information to the minimum needed for club administration. Follow school-approved consent, access, retention, and deletion procedures. Confirm the privacy policy with school leadership before collecting student information.
- When changing RLS policies, RPC grants, storage policies, or review workflows, add a migration and verify both anonymous and authenticated access.
