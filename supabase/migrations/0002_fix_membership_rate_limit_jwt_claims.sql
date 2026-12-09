create or replace function public.consume_membership_rate_limit(p_key text)
returns boolean
language plpgsql
security definer
set search_path = public
as $function$
declare
  n integer;
begin
  -- PostgREST 17 exposes JWT claims through request.jwt.claims.
  -- Keep the legacy setting as a fallback for older PostgREST versions.
  if coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    ''
  ) <> 'service_role' then
    raise exception 'forbidden';
  end if;

  if p_key !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid rate key';
  end if;

  insert into public.membership_rate_limits(rate_key, window_start, attempts)
  values (p_key, now(), 1)
  on conflict (rate_key) do update set
    attempts = case
      when membership_rate_limits.window_start < now() - interval '1 hour' then 1
      else membership_rate_limits.attempts + 1
    end,
    window_start = case
      when membership_rate_limits.window_start < now() - interval '1 hour' then now()
      else membership_rate_limits.window_start
    end
  returning attempts into n;

  return n <= 3;
end;
$function$;

revoke all on function public.consume_membership_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_membership_rate_limit(text) to service_role;
