-- PostgREST 17 exposes JWT claims through request.jwt.claims.
-- Retain the legacy setting as a fallback for older PostgREST versions.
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
    values(s.project_title,concat_ws(E'\\n\\n',nullif(s.problem,''),nullif(s.solution,'')),s.problem,s.solution,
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

create or replace function public.review_research_submission(p_submission_id uuid,p_status text,p_admin_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare s public.research_submissions%rowtype;
begin
  if coalesce(nullif(current_setting('request.jwt.claim.role',true),''),nullif(current_setting('request.jwt.claims',true),'')::jsonb ->> 'role','') <> 'service_role' then raise exception 'forbidden'; end if;
  if p_status not in ('Submitted','Under Review','Accepted','Rejected') then raise exception 'invalid research submission status'; end if;
  if not exists(select 1 from public.profiles where id=p_admin_id and role in ('super_admin','content_editor')) then raise exception 'administrator required'; end if;
  select * into s from public.research_submissions where id=p_submission_id for update;
  if not found then raise exception 'research submission not found'; end if;
  update public.research_submissions set status=p_status,reviewed_at=now() where id=p_submission_id;
  if p_status='Accepted' then
    insert into public.research(title,abstract,authors,category,status,publication_date,pdf_url,external_url,featured,visibility,research_submission_id)
    values(s.paper_title,s.abstract,
      case when nullif(trim(s.coauthors),'') is null then array[s.submitter_name]::text[] else array[s.submitter_name,s.coauthors]::text[] end,
      coalesce(nullif(trim(s.research_area),''),'Artificial Intelligence'),'Published',current_date,s.paper_url,nullif(s.dataset_url,''),false,'public',s.id)
    on conflict(research_submission_id) where research_submission_id is not null
    do update set title=excluded.title,abstract=excluded.abstract,authors=excluded.authors,category=excluded.category,
      status='Published',publication_date=current_date,pdf_url=excluded.pdf_url,external_url=excluded.external_url,visibility='public';
  else update public.research set visibility='private' where research_submission_id=p_submission_id;
  end if;
end; $$;
revoke all on function public.review_research_submission(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.review_research_submission(uuid,text,uuid) to service_role;

create or replace function public.consume_chatbot_rate_limit(p_key text)
returns boolean language plpgsql security definer set search_path=public as $$
declare n integer;
begin
  if coalesce(nullif(current_setting('request.jwt.claim.role',true),''),nullif(current_setting('request.jwt.claims',true),'')::jsonb ->> 'role','') <> 'service_role' then raise exception 'forbidden'; end if;
  if p_key !~ '^[0-9a-f]{64}$' then raise exception 'invalid rate key'; end if;
  delete from public.chatbot_rate_limits where window_start<now()-interval '2 days';
  insert into public.chatbot_rate_limits(rate_key,window_start,attempts) values(p_key,now(),1)
  on conflict(rate_key) do update set
    attempts=case when public.chatbot_rate_limits.window_start<now()-interval '1 hour' then 1 else public.chatbot_rate_limits.attempts+1 end,
    window_start=case when public.chatbot_rate_limits.window_start<now()-interval '1 hour' then now() else public.chatbot_rate_limits.window_start end
  returning attempts into n;
  return n<=20;
end; $$;
revoke all on function public.consume_chatbot_rate_limit(text) from public,anon,authenticated;
grant execute on function public.consume_chatbot_rate_limit(text) to service_role;
