-- Consolidate achievement SELECT access into one policy for authenticated users.
drop policy if exists "admins manage achievements" on public.achievements;
create policy "admins insert achievements" on public.achievements
  for insert to authenticated with check (private.is_admin());
create policy "admins update achievements" on public.achievements
  for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "admins delete achievements" on public.achievements
  for delete to authenticated using (private.is_admin());
drop policy if exists "authenticated read public achievements" on public.achievements;
create policy "authenticated read public achievements" on public.achievements
  for select to authenticated using (visibility = 'public' or private.is_admin());

-- Index foreign-key columns used for joins and deletes.
create index if not exists activity_logs_admin_id_idx on public.activity_logs(admin_id);
create index if not exists admin_access_requests_reviewed_by_idx on public.admin_access_requests(reviewed_by);
create index if not exists research_questions_related_research_id_idx on public.research_questions(related_research_id);
