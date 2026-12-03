create table if not exists public.favicon_daily_usage (
  usage_date date not null,
  subject_key text not null,
  action text not null check (action in ('search', 'create')),
  used integer not null default 0 check (used >= 0),
  primary key (usage_date, subject_key, action)
);

create table if not exists public.favicon_daily_search_domains (
  usage_date date not null,
  subject_key text not null,
  domain text not null,
  primary key (usage_date, subject_key, domain)
);

alter table public.favicon_daily_usage enable row level security;
alter table public.favicon_daily_search_domains enable row level security;

create or replace function public.consume_favicon_quota(
  p_subject_key text,
  p_action text,
  p_domain text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usage_date date := (pg_catalog.now() at time zone 'UTC')::date;
  v_limit integer;
  v_used integer;
  v_lock_key text;
begin
  if p_subject_key is null or length(p_subject_key) > 160 then
    raise exception 'Invalid quota subject';
  end if;
  if p_action is null or p_action not in ('search', 'create') then
    raise exception 'Invalid quota action';
  end if;
  if p_action = 'search' and (p_domain is null or length(p_domain) > 253) then
    raise exception 'Invalid search domain';
  end if;

  if p_subject_key like 'user:%' then
    v_limit := case p_action when 'search' then 15 else 3 end;
  elsif p_subject_key like 'ip:%' then
    v_limit := case p_action when 'search' then 5 else 1 end;
  else
    raise exception 'Invalid quota subject';
  end if;

  v_lock_key := p_subject_key || ':' || v_usage_date::text || ':' || p_action;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_lock_key, 0));

  if p_action = 'search' then
    if exists (
      select 1
      from public.favicon_daily_search_domains
      where usage_date = v_usage_date
        and subject_key = p_subject_key
        and domain = p_domain
    ) then
      return pg_catalog.jsonb_build_object('allowed', true);
    end if;
  end if;

  select coalesce(used, 0)
    into v_used
    from public.favicon_daily_usage
    where usage_date = v_usage_date
      and subject_key = p_subject_key
      and action = p_action;

  if coalesce(v_used, 0) >= v_limit then
    return pg_catalog.jsonb_build_object('allowed', false);
  end if;

  if p_action = 'search' then
    insert into public.favicon_daily_search_domains (usage_date, subject_key, domain)
    values (v_usage_date, p_subject_key, p_domain);
  end if;

  insert into public.favicon_daily_usage (usage_date, subject_key, action, used)
  values (v_usage_date, p_subject_key, p_action, 1)
  on conflict (usage_date, subject_key, action)
  do update set used = public.favicon_daily_usage.used + 1;

  return pg_catalog.jsonb_build_object('allowed', true);
end;
$$;

revoke all on function public.consume_favicon_quota(text, text, text) from public, anon, authenticated;
grant execute on function public.consume_favicon_quota(text, text, text) to service_role;

create or replace function public.purge_favicon_quota_history(p_keep_days integer default 35)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cutoff date := (pg_catalog.now() at time zone 'UTC')::date - greatest(p_keep_days, 1);
begin
  delete from public.favicon_daily_search_domains where usage_date < v_cutoff;
  delete from public.favicon_daily_usage where usage_date < v_cutoff;
end;
$$;

revoke all on function public.purge_favicon_quota_history(integer) from public, anon, authenticated;
grant execute on function public.purge_favicon_quota_history(integer) to service_role;
