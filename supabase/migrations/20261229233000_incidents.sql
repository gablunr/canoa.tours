create table analytics.incidents (
	day date not null,
	category text not null check (category in ('javascript','promise','database','checkout','webhook','confirmation','email','server')),
	page text not null check (page = '' or page ~ '^/([a-z0-9-]+(/[a-z0-9-]+)?)?$' and length(page) <= 200),
	device text not null check (device in ('server','desktop','mobile','tablet')),
	occurrences bigint not null default 1,
	last_seen timestamptz not null default now(),
	primary key(day, category, page, device),
	check (case when category in ('javascript','promise') then device <> 'server' and page <> '' else device = 'server' and page = '' end)
);

create table analytics.incident_alerts (
	category text primary key,
	claimed_at timestamptz not null default now(),
	failed_at timestamptz
);

alter table analytics.incidents enable row level security;
alter table analytics.incident_alerts enable row level security;
revoke all on analytics.incidents, analytics.incident_alerts from public, anon, authenticated, service_role;

create function public.incident_record(p_category text, p_page text default '', p_device text default 'server')
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
	insert into analytics.incidents(day,category,page,device)
	values ((now() at time zone 'America/Santo_Domingo')::date,p_category,p_page,p_device)
	on conflict (day,category,page,device) do update
	set occurrences = analytics.incidents.occurrences + 1, last_seen = greatest(analytics.incidents.last_seen, now());

	if p_device <> 'server' then return false; end if;
	insert into analytics.incident_alerts(category) values(p_category)
	on conflict (category) do update set claimed_at = now(), failed_at = null
	where analytics.incident_alerts.claimed_at <= now() - interval '30 minutes';
	return found;
end;
$$;

create function public.incident_delivery_failed(p_category text)
returns void
language sql
security definer
set search_path = pg_catalog
as $$
	update analytics.incident_alerts set failed_at = now() where category = p_category
$$;

create function public.incident_report(p_days integer default 7)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog
as $$
	with totals as (
		select category, page, device, sum(occurrences) as hits, max(last_seen) as latest
		from analytics.incidents
		where day > (now() at time zone 'America/Santo_Domingo')::date - least(365, greatest(1, p_days))
		group by category, page, device
	), outstanding as (
		select count(*) as pending from public.bookings b
		where b.status = 'pending_payment'
		and exists (select from public.payments p where p.booking_id=b.id and p.status='succeeded' and p.kind='deposit'
			and p.created_at < now() - interval '10 minutes')
		and not exists (select from analytics.test_bookings t where t.booking_id=b.id)
	)
	select jsonb_build_object(
		'groups', coalesce((select jsonb_agg(to_jsonb(t) order by latest desc) from totals t), '[]'::jsonb),
		'pending', (select pending from outstanding),
		'deliveryFailed', exists (select from analytics.incident_alerts where failed_at > now() - interval '24 hours')
	)
$$;

create function public.incident_maintain()
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
	delete from analytics.incidents where day <= (now() at time zone 'America/Santo_Domingo')::date - 365;
	delete from analytics.incident_alerts where claimed_at < now() - interval '1 day';
	return (public.incident_report(1)->>'pending')::bigint > 0;
end;
$$;

revoke all on function public.incident_record(text,text,text), public.incident_report(integer), public.incident_delivery_failed(text), public.incident_maintain() from public, anon, authenticated;
grant execute on function public.incident_record(text,text,text), public.incident_report(integer), public.incident_delivery_failed(text), public.incident_maintain() to service_role;
