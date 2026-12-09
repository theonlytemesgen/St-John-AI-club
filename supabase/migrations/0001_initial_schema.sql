-- St. John AI Club: initial production-oriented schema. Run once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null check (char_length(full_name) between 2 and 100),
 email text not null unique,
 role text not null default 'content_editor' check (role in ('super_admin','content_editor')),
 created_at timestamptz not null default now()
);
create table if not exists public.research (
 id uuid primary key default gen_random_uuid(), title text not null, abstract text not null default '', authors text[] not null default '{}', category text not null default 'Artificial Intelligence',
 status text not null default 'Proposed' check(status in ('Proposed','In Progress','Under Review','Published','Completed')),
 publication_date date, pdf_url text, external_url text, featured boolean not null default false,
 visibility text not null default 'private' check(visibility in ('private','public')), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(), title text not null, description text not null default '', problem text, solution text, technologies text[] not null default '{}', team_members text[] not null default '{}', category text not null default 'Software Development', image_url text, github_url text, demo_url text,
 status text not null default 'Proposed' check(status in ('Proposed','In Progress','Completed','Archived')), featured boolean not null default false, visibility text not null default 'private' check(visibility in ('private','public')), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.events (
 id uuid primary key default gen_random_uuid(), title text not null, description text not null default '', event_date timestamptz not null, location text not null default '', image_url text, registration_url text,
 status text not null default 'Scheduled' check(status in ('Scheduled','Completed','Cancelled','Archived')), visibility text not null default 'private' check(visibility in ('private','public')), created_at timestamptz not null default now()
);
create table if not exists public.team_members (
 id uuid primary key default gen_random_uuid(), name text not null, position text not null, biography text not null default '', responsibilities text, interests text, image_url text, display_order integer not null default 0, is_visible boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.announcements (
 id uuid primary key default gen_random_uuid(), title text not null, description text not null default '', category text not null default 'Announcement', image_url text, source_url text, publication_date date not null default current_date,
 status text not null default 'Draft' check(status in ('Draft','Published','Archived')), created_at timestamptz not null default now()
);
create table if not exists public.resources (
 id uuid primary key default gen_random_uuid(), title text not null, description text not null default '', category text not null default 'Computer Science', resource_url text not null, resource_type text not null default 'Article', visibility text not null default 'private' check(visibility in ('private','public')), created_at timestamptz not null default now()
);
create table if not exists public.membership_applications (
 id uuid primary key default gen_random_uuid(), full_name text not null, email text not null, grade text not null, interests text not null, skills text not null default '', motivation text not null,
 status text not null default 'Pending' check(status in ('Pending','Under Review','Approved','Rejected')), created_at timestamptz not null default now(), reviewed_at timestamptz
);
create unique index if not exists membership_one_active_email on public.membership_applications(lower(email)) where status in ('Pending','Under Review','Approved');
create table if not exists public.gallery (
 id uuid primary key default gen_random_uuid(), image_url text not null, caption text not null default '', category text not null default 'Club activities', event_date date, visibility text not null default 'private' check(visibility in ('private','public')), created_at timestamptz not null default now()
);
create table if not exists public.research_questions (
 id uuid primary key default gen_random_uuid(), question text not null, description text not null default '', category text not null default 'Artificial Intelligence', related_research_id uuid references public.research(id) on delete set null, visibility text not null default 'public' check(visibility in ('private','public')), created_at timestamptz not null default now()
);
create table if not exists public.website_settings (
 id uuid primary key default gen_random_uuid(), setting_key text not null unique check(char_length(setting_key) between 2 and 80), setting_value text not null default '', updated_at timestamptz not null default now()
);
create table if not exists public.activity_logs (
 id uuid primary key default gen_random_uuid(), admin_id uuid references public.profiles(id) on delete set null, action text not null, entity_type text not null, entity_id text, created_at timestamptz not null default now()
);
create table if not exists public.membership_rate_limits (
 rate_key text primary key, window_start timestamptz not null default now(), attempts integer not null default 0
);
create index if not exists research_public_idx on public.research(status,visibility,publication_date desc);
create index if not exists projects_public_idx on public.projects(visibility,created_at desc);
create index if not exists events_date_idx on public.events(event_date);
create index if not exists announcements_public_idx on public.announcements(status,publication_date desc);
create index if not exists resources_public_idx on public.resources(visibility,category);
create index if not exists applications_status_idx on public.membership_applications(status,created_at desc);
create index if not exists activity_logs_created_idx on public.activity_logs(created_at desc);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
drop trigger if exists research_updated_at on public.research; create trigger research_updated_at before update on public.research for each row execute function public.set_updated_at();
drop trigger if exists projects_updated_at on public.projects; create trigger projects_updated_at before update on public.projects for each row execute function public.set_updated_at();
drop trigger if exists settings_updated_at on public.website_settings; create trigger settings_updated_at before update on public.website_settings for each row execute function public.set_updated_at();

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=auth.uid() and role in ('super_admin','content_editor')); $$;
create or replace function public.is_super_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='super_admin'); $$;
revoke all on function public.is_admin() from public; grant execute on function public.is_admin() to anon,authenticated;
revoke all on function public.is_super_admin() from public; grant execute on function public.is_super_admin() to anon,authenticated;

alter table public.profiles enable row level security;
alter table public.research enable row level security;
alter table public.projects enable row level security;
alter table public.events enable row level security;
alter table public.team_members enable row level security;
alter table public.announcements enable row level security;
alter table public.resources enable row level security;
alter table public.membership_applications enable row level security;
alter table public.gallery enable row level security;
alter table public.research_questions enable row level security;
alter table public.website_settings enable row level security;
alter table public.activity_logs enable row level security;
alter table public.membership_rate_limits enable row level security;

drop policy if exists "admins read profiles" on public.profiles; create policy "admins read profiles" on public.profiles for select to authenticated using (id=auth.uid() or public.is_super_admin());
drop policy if exists "super admins manage profiles" on public.profiles; create policy "super admins manage profiles" on public.profiles for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
-- Editors and super admins can manage content. Public reads only explicitly published/visible records.
create policy "public read published research" on public.research for select to anon,authenticated using (status='Published' and visibility='public' or public.is_admin());
create policy "admins manage research" on public.research for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read public projects" on public.projects for select to anon,authenticated using (visibility='public' or public.is_admin());
create policy "admins manage projects" on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read public events" on public.events for select to anon,authenticated using (visibility='public' or public.is_admin());
create policy "admins manage events" on public.events for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read visible team" on public.team_members for select to anon,authenticated using (is_visible or public.is_admin());
create policy "admins manage team" on public.team_members for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read published announcements" on public.announcements for select to anon,authenticated using (status='Published' or public.is_admin());
create policy "admins manage announcements" on public.announcements for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read public resources" on public.resources for select to anon,authenticated using (visibility='public' or public.is_admin());
create policy "admins manage resources" on public.resources for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins read applications" on public.membership_applications for select to authenticated using (public.is_admin());
create policy "admins update applications" on public.membership_applications for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read public gallery" on public.gallery for select to anon,authenticated using (visibility='public' or public.is_admin());
create policy "admins manage gallery" on public.gallery for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read public research questions" on public.research_questions for select to anon,authenticated using (visibility='public' or public.is_admin());
create policy "admins manage research questions" on public.research_questions for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "public read website settings" on public.website_settings for select to anon,authenticated using (setting_key in ('contact_email','instagram_url','telegram_url','school_website_url','competitions_participated') or public.is_super_admin());
create policy "super admins manage settings" on public.website_settings for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
create policy "super admins read logs" on public.activity_logs for select to authenticated using (public.is_super_admin());
create policy "admins insert logs" on public.activity_logs for insert to authenticated with check (public.is_admin() and admin_id=auth.uid());

-- Atomic hourly rate limit. This SECURITY DEFINER RPC is callable only by service_role.
-- It has a fixed search_path, accepts only a SHA-256 key, and cannot read or mutate application records.
create or replace function public.consume_membership_rate_limit(p_key text)
returns boolean language plpgsql security definer set search_path=public as $$
declare n integer; begin
 if coalesce(current_setting('request.jwt.claim.role',true),'') <> 'service_role' then raise exception 'forbidden'; end if;
 if p_key !~ '^[0-9a-f]{64}$' then raise exception 'invalid rate key'; end if;
 insert into public.membership_rate_limits(rate_key,window_start,attempts) values(p_key,now(),1)
 on conflict(rate_key) do update set
  attempts=case when membership_rate_limits.window_start < now()-interval '1 hour' then 1 else membership_rate_limits.attempts+1 end,
  window_start=case when membership_rate_limits.window_start < now()-interval '1 hour' then now() else membership_rate_limits.window_start end
 returning attempts into n;
 return n<=3;
end; $$;
revoke all on function public.consume_membership_rate_limit(text) from public,anon,authenticated;
grant execute on function public.consume_membership_rate_limit(text) to service_role;

-- No anonymous INSERT policy exists on membership_applications or the rate-limit table.

-- Storage buckets: public reads are allowed for published media; only admins can write.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('research-papers','research-papers',false,8388608,array['application/pdf']),
 ('project-images','project-images',false,8388608,array['image/jpeg','image/png','image/webp']),
 ('event-images','event-images',false,8388608,array['image/jpeg','image/png','image/webp']),
 ('team-images','team-images',false,8388608,array['image/jpeg','image/png','image/webp']),
 ('gallery-images','gallery-images',false,8388608,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy "admins read club media" on storage.objects for select to authenticated using (bucket_id in ('research-papers','project-images','event-images','team-images','gallery-images') and public.is_admin());
create policy "admins upload club media" on storage.objects for insert to authenticated with check (bucket_id in ('research-papers','project-images','event-images','team-images','gallery-images') and public.is_admin());
create policy "admins update club media" on storage.objects for update to authenticated using (bucket_id in ('research-papers','project-images','event-images','team-images','gallery-images') and public.is_admin()) with check (bucket_id in ('research-papers','project-images','event-images','team-images','gallery-images') and public.is_admin());
create policy "admins delete club media" on storage.objects for delete to authenticated using (bucket_id in ('research-papers','project-images','event-images','team-images','gallery-images') and public.is_admin());

-- Explicit Data API grants; RLS above remains the actual row-level authorization boundary.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.research,public.projects,public.events,public.team_members,public.announcements,public.resources,public.gallery,public.research_questions,public.website_settings to anon;
grant select,insert,update,delete on all tables in schema public to authenticated;
grant all privileges on all tables in schema public to service_role;

-- No fake members, papers, projects, events, or achievements are seeded.
