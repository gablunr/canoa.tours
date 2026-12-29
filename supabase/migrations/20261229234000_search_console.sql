create table analytics.search_cache (
	id boolean primary key default true check(id),
	reports jsonb not null,
	synced_at timestamptz not null default now()
);
alter table analytics.search_cache enable row level security;
revoke all on analytics.search_cache from public, anon, authenticated, service_role;

create function public.analytics_save_search(p_reports jsonb) returns void
language plpgsql security definer set search_path = pg_catalog as $$
begin
	if not (p_reports ?& array['7','30','90','365']) or pg_column_size(p_reports)>2000000
		or exists (select from jsonb_each(p_reports) t where jsonb_typeof(t.value->'dates') is distinct from 'array'
		or jsonb_typeof(t.value->'pages') is distinct from 'array' or jsonb_typeof(t.value->'queries') is distinct from 'array')
	then raise exception 'invalid_search_report'; end if;
	insert into analytics.search_cache (reports) values (p_reports)
	on conflict(id) do update set reports=excluded.reports,synced_at=now()
	where (excluded.reports->'7'->>'to')::date >= (analytics.search_cache.reports->'7'->>'to')::date;
end;
$$;

create function public.analytics_search(p_days integer) returns jsonb
language sql stable security definer set search_path = pg_catalog as $$
	select reports->p_days::text from analytics.search_cache where id and synced_at>now()-interval '12 months'
$$;

revoke all on function public.analytics_save_search(jsonb),public.analytics_search(integer) from public,anon,authenticated;
grant execute on function public.analytics_save_search(jsonb),public.analytics_search(integer) to service_role;
