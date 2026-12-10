create table if not exists public.research_submissions (
 id uuid primary key default gen_random_uuid(),
 submitter_name text not null check(char_length(submitter_name) between 2 and 100),
 email text not null check(char_length(email) between 3 and 254),
 grade text not null check(char_length(grade) between 1 and 30),
 paper_title text not null check(char_length(paper_title) between 3 and 200),
 coauthors text not null default '', research_area text not null default 'Artificial Intelligence',
 abstract text not null check(char_length(abstract) between 50 and 5000),
 methodology text not null default '',
 paper_url text not null check(char_length(paper_url) between 8 and 1000),
 dataset_url text, status text not null default 'Submitted' check(status in ('Submitted','Under Review','Accepted','Rejected')),
 created_at timestamptz not null default now(), reviewed_at timestamptz
);
create index if not exists research_submissions_status_idx on public.research_submissions(status,created_at desc);
create index if not exists research_submissions_email_idx on public.research_submissions(lower(email));
alter table public.research_submissions enable row level security;
create policy "admins read research submissions" on public.research_submissions for select to authenticated using(private.is_admin());
create policy "admins update research submissions" on public.research_submissions for update to authenticated using(private.is_admin()) with check(private.is_admin());
grant select,update on public.research_submissions to authenticated;
grant all privileges on public.research_submissions to service_role;
insert into public.website_settings(setting_key,setting_value) values('research_submissions_open','true') on conflict(setting_key) do nothing;