-- Organizer portal extensions: project submissions and admin access requests.
create table if not exists public.project_submissions (
  id uuid primary key default gen_random_uuid(),
  submitter_name text not null check (char_length(submitter_name) between 2 and 100),
  email text not null check (char_length(email) between 3 and 254),
  grade text not null check (char_length(grade) between 1 and 30),
  project_title text not null check (char_length(project_title) between 2 and 160),
  team_name text,
  problem text not null check (char_length(problem) between 20 and 3000),
  solution text not null check (char_length(solution) between 20 and 3000),
  demo_url text,
  repository_url text,
  ai_tools text not null default '',
  team_reflection text not null check (char_length(team_reflection) between 20 and 2000),
  status text not null default 'Submitted'
    check (status in ('Submitted','Under Review','Accepted','Rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists project_submissions_status_idx
  on public.project_submissions(status, created_at desc);
create index if not exists project_submissions_email_idx
  on public.project_submissions(lower(email));

create table if not exists public.admin_access_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 100),
  email text not null check (char_length(email) between 3 and 254),
  reason text not null check (char_length(reason) between 10 and 1000),
  status text not null default 'Pending'
    check (status in ('Pending','Approved','Rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null
);

create unique index if not exists admin_access_one_pending_email
  on public.admin_access_requests(lower(email))
  where status = 'Pending';
create index if not exists admin_access_requests_status_idx
  on public.admin_access_requests(status, created_at desc);

alter table public.project_submissions enable row level security;
alter table public.admin_access_requests enable row level security;

drop policy if exists "admins read project submissions" on public.project_submissions;
create policy "admins read project submissions"
  on public.project_submissions for select to authenticated
  using (private.is_admin());
drop policy if exists "admins update project submissions" on public.project_submissions;
create policy "admins update project submissions"
  on public.project_submissions for update to authenticated
  using (private.is_admin()) with check (private.is_admin());

drop policy if exists "super admins read access requests" on public.admin_access_requests;
create policy "super admins read access requests"
  on public.admin_access_requests for select to authenticated
  using (private.is_super_admin());
drop policy if exists "super admins update access requests" on public.admin_access_requests;
create policy "super admins update access requests"
  on public.admin_access_requests for update to authenticated
  using (private.is_super_admin()) with check (private.is_super_admin());

grant select, update on public.project_submissions to authenticated;
grant select, update on public.admin_access_requests to authenticated;
grant all privileges on public.project_submissions, public.admin_access_requests to service_role;

-- Project submissions are enabled initially; a Super Admin can close them in Website settings.
insert into public.website_settings(setting_key, setting_value)
values ('project_submissions_open', 'true')
on conflict (setting_key) do nothing;
