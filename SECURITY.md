# Security

- Never commit environment files or secrets.
- Keep the Supabase service-role key server-side only. Never expose it through a `NEXT_PUBLIC_` variable.
- Enable Row Level Security on every table exposed through the Supabase API.
- Validate and authorize every server action and upload.
- Use least-privilege storage policies and review administrator access regularly.
- Configure production authentication redirect URLs to the deployed site.
- Report suspected vulnerabilities privately to the club's maintainers.
