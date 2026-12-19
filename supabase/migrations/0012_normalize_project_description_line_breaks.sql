-- Use actual newline characters when combining the problem and solution into a public project description.
create or replace function public.review_project_submission(p_submission_id uuid,p_status text,p_admin_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare s public.project_submissions%rowtype;
begin
  if coalesce(nullif(current_setting('request.jwt.claim.role',true),''),nullif(current_setting('request.jwt.claims',true),'')::jsonb ->> 'role','') <> 'service_role' then raise exception 'forbidden'; end if;
  if p_status not in ('Submitted','Under Review','Accepted','Rejected') then raise exception 'invalid project submission status'; end if;
  if not exists(select 1 from public.profiles where id=p_admin_id and role in ('super_admin','content_editor')) then raise exception 'administrator required'; end if;
  select * into s from public.project_submissions where id=p_submission_id for update;
  if not found then raise exception 'project submission not found'; end if;
  update public.project_submissions set status=p_status,reviewed_at=now() where id=p_submission_id;
  if p_status='Accepted' then
    insert into public.projects(title,description,problem,solution,technologies,team_members,category,github_url,demo_url,status,featured,visibility,project_submission_id)
    values(s.project_title,concat_ws(chr(10)||chr(10),nullif(s.problem,''),nullif(s.solution,'')),s.problem,s.solution,
      case when nullif(trim(s.ai_tools),'') is null then '{}'::text[] else array[s.ai_tools] end,
      case when nullif(trim(s.team_name),'') is null then array[s.submitter_name]::text[] else array[s.team_name,s.submitter_name]::text[] end,
      'Student project',nullif(s.repository_url,''),nullif(s.demo_url,''),'Proposed',true,'public',s.id)
    on conflict(project_submission_id) where project_submission_id is not null
    do update set title=excluded.title,description=excluded.description,problem=excluded.problem,solution=excluded.solution,
      technologies=excluded.technologies,team_members=excluded.team_members,category=excluded.category,
      github_url=excluded.github_url,demo_url=excluded.demo_url,featured=true,visibility='public';
  else update public.projects set visibility='private',featured=false where project_submission_id=p_submission_id;
  end if;
end; $$;
revoke all on function public.review_project_submission(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.review_project_submission(uuid,text,uuid) to service_role;
