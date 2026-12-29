create schema analytics;
revoke all on schema analytics from public, anon, authenticated, service_role;

create table analytics.events (
	session_id uuid not null,
	id uuid not null,
	occurred_at timestamptz not null check (isfinite(occurred_at)),
	name text not null check (name in (
		'page_view', 'comparison_view', 'comparison_used', 'tour_selected', 'whatsapp_click',
		'date_selected', 'details_step', 'payment_step', 'payment_ready', 'checkout_error', 'web_vital'
	)),
	path text not null check (
		length(path) <= 200 and path ~ '^/([a-z0-9-]+(/[a-z0-9-]+)?)?$'
		and path !~ '^/(manage|booking|account|api)(/|$)'
	),
	tour text check (length(tour) <= 200 and tour ~ '^/[a-z0-9-]+/[a-z0-9-]+$' and tour !~ '^/(manage|booking|account|api)/'),
	device text not null check (device in ('mobile', 'tablet', 'desktop')),
	country text check (country ~ '^[A-Z]{2}$'),
	referrer text check (length(referrer) <= 253 and referrer ~ '^[a-z0-9.-]+$'),
	channel text not null check (channel in ('direct', 'search', 'social', 'paid', 'referral', 'email', 'campaign', 'ai')),
	campaign text check (campaign ~ '^[a-zA-Z0-9._-]{1,100}$'),
	metric text check (metric in ('LCP', 'INP', 'CLS', 'FCP', 'TTFB')),
	value double precision check (value between 0 and 3600000),
	reason text check (reason in ('booking_create', 'payment_load', 'payment_confirm', 'availability', 'pickup', 'quote', 'comparison', 'link')),
	primary key (session_id, id),
	check ((name = 'web_vital') = (metric is not null) and (metric is null) = (value is null)),
	check (reason is null or (name = 'tour_selected' and reason in ('comparison', 'link'))
		or (name = 'checkout_error' and reason not in ('comparison', 'link')))
);

create index analytics_events_time on analytics.events (occurred_at);
create index analytics_events_session_time on analytics.events (session_id, occurred_at);

create table analytics.links (
	booking_id uuid primary key,
	session_id uuid not null,
	linked_at timestamptz not null default now()
);

create index analytics_links_session on analytics.links (session_id);

create table analytics.daily (
	day date primary key,
	first_at timestamptz not null,
	last_at timestamptz not null,
	event_count bigint not null check (event_count > 0),
	active_sessions bigint not null,
	started_sessions bigint not null,
	views bigint not null,
	event_counts jsonb not null,
	attributed_sales jsonb not null
);

create table analytics.maintenance (
	singleton boolean primary key default true check (singleton),
	last_run timestamptz,
	last_check timestamptz
);

alter table analytics.events enable row level security;
alter table analytics.links enable row level security;
alter table analytics.daily enable row level security;
alter table analytics.maintenance enable row level security;
revoke all on all tables in schema analytics from public, anon, authenticated, service_role;

create function public.analytics_ingest(p_session uuid, p_events jsonb)
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
	n integer;
begin
	if p_session is null or jsonb_typeof(p_events) is distinct from 'array' or pg_column_size(p_events) > 65536 then
		raise exception 'analytics_bad_batch';
	end if;
	n := jsonb_array_length(p_events);
	if n not between 1 and 32 or exists (
		select from jsonb_array_elements(p_events) e
		where e->>'at' is null or (e->>'at')::timestamptz not between now() - interval '30 minutes' and now() + interval '2 minutes'
	) then
		raise exception 'analytics_bad_batch';
	end if;

	perform pg_advisory_xact_lock(hashtextextended(p_session::text, 0));

	insert into analytics.events as current_event (
		session_id, id, occurred_at, name, path, tour, device, country, referrer, channel, campaign, metric, value, reason
	)
	select distinct on ((e->>'id')::uuid) p_session, (e->>'id')::uuid, (e->>'at')::timestamptz,
		e->>'name', e->>'path', e->>'tour', e->>'device', e->>'country', e->>'referrer',
		e->>'channel', e->>'campaign', e->>'metric', (e->>'value')::double precision, e->>'reason'
	from jsonb_array_elements(p_events) with ordinality as batch(e, seq)
	order by (e->>'id')::uuid, (e->>'at')::timestamptz desc, seq desc
	on conflict (session_id, id) do update
	set value = excluded.value, occurred_at = excluded.occurred_at
	where current_event.name = 'web_vital' and excluded.name = 'web_vital'
		and current_event.metric = excluded.metric and current_event.path = excluded.path
		and current_event.occurred_at <= excluded.occurred_at;

	if exists (
		select from analytics.events where session_id = p_session
		having count(*) > 2000 or count(*) filter (where occurred_at >= now() - interval '1 minute') > 300
	) then
		raise exception 'analytics_session_limit';
	end if;
end;
$$;

create function public.analytics_link(p_session uuid, p_booking uuid, p_tour text)
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
	if not exists (
		select from public.bookings b
		join public.products p on p.id = b.product_id
		join public.product_translations t on t.product_id = p.id and t.locale = 'es'
		where b.id = p_booking and b.created_at >= now() - interval '30 minutes'
			and '/' || p.destination_slug || '/' || t.slug = p_tour
	) or not exists (
		select from analytics.events e
		where e.session_id = p_session and e.name = 'page_view' and e.path = p_tour
			and e.occurred_at >= now() - interval '30 minutes'
	) then
		raise exception 'analytics_unmatched_booking';
	end if;
	insert into analytics.links (booking_id, session_id) values (p_booking, p_session)
	on conflict (booking_id) do nothing;
end;
$$;

create function public.analytics_check()
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
	probe_session uuid := gen_random_uuid();
	probe_id uuid := gen_random_uuid();
begin
	perform public.analytics_ingest(probe_session, jsonb_build_array(jsonb_build_object(
		'id', probe_id, 'at', now(), 'name', 'page_view', 'path', '/', 'channel', 'direct', 'device', 'desktop'
	)));
	delete from analytics.events where session_id = probe_session and id = probe_id;
	if not found then raise exception 'analytics_check_failed'; end if;
	insert into analytics.maintenance (last_check) values (now())
	on conflict (singleton) do update set last_check = excluded.last_check;
end;
$$;

create function analytics.health()
returns jsonb
language sql
stable
set search_path = pg_catalog
as $$
	select jsonb_build_object(
		'first', least((select min(occurred_at) from analytics.events), (select min(first_at) from analytics.daily)),
		'last', greatest((select max(occurred_at) from analytics.events), (select max(last_at) from analytics.daily)),
		'aggregated', (select last_run from analytics.maintenance),
		'checked', (select last_check from analytics.maintenance),
		'bytes', (select sum(pg_total_relation_size(oid)) from pg_class where relnamespace = 'analytics'::regnamespace and relkind = 'r')
	);
$$;

revoke all on function analytics.health() from public, anon, authenticated, service_role;

create function public.analytics_recent()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
declare
	events jsonb;
begin
	with recent as (
		select distinct on (session_id) session_id, occurred_at, name, path, device, channel
		from analytics.events
		where occurred_at >= now() - interval '5 minutes'
		order by session_id, occurred_at desc
		limit 20001
	)
	select case when count(*) <= 20000 then coalesce(jsonb_agg(
		jsonb_build_object(
			'session', session_id, 'at', occurred_at, 'name', name, 'path', path,
			'device', device, 'channel', channel
		)
	), '[]'::jsonb) end into events from recent;
	if events is null then raise exception 'analytics_report_too_large'; end if;
	return jsonb_build_object('events', events, 'sales', '[]'::jsonb, 'health', analytics.health());
end;
$$;

create function public.analytics_report(p_from date, p_to date, p_mode text default 'all')
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
declare
	from_ts timestamptz := p_from::timestamp at time zone 'America/Santo_Domingo';
	until_ts timestamptz := (p_to + 1)::timestamp at time zone 'America/Santo_Domingo';
	events jsonb;
	sales jsonb;
	payment_totals jsonb;
	vital_groups jsonb;
	health jsonb;
	days integer := p_to - p_from + 1;
	anchor date := least(p_to, (now() at time zone 'America/Santo_Domingo')::date - 1);
begin
	if p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to)
		or p_to - p_from not between 0 and 30 then
		raise exception 'analytics_invalid_period';
	end if;

	if p_mode is null or p_mode not in ('all', 'traffic', 'vitals') then
		raise exception 'analytics_invalid_mode';
	end if;

	health := analytics.health();
	select health || jsonb_build_object(
		'previous', case when count(*) = 2 * days then jsonb_build_object(
			'sessions', sum(started_sessions) filter (where day <= anchor - days),
			'views', sum(views) filter (where day <= anchor - days),
			'currentSessions', sum(started_sessions) filter (where day > anchor - days),
			'currentViews', sum(views) filter (where day > anchor - days)
		) end
	) into health
	from analytics.daily
	where day > anchor - 2 * days and day <= anchor
		and day > (select min(day) from analytics.daily);

	if p_mode = 'vitals' then
		if exists (
			select from analytics.events
			where name = 'web_vital' and occurred_at >= from_ts and occurred_at < until_ts
			offset 100000
		) then
			raise exception 'analytics_report_too_large';
		end if;
		with grouped as (
			select path, device, metric, array_agg(value order by occurred_at) samples, max(occurred_at) as last
			from analytics.events
			where name = 'web_vital' and occurred_at >= from_ts and occurred_at < until_ts
			group by path, device, metric
		)
		select coalesce(jsonb_agg(to_jsonb(g) order by path, device, metric), '[]'::jsonb)
		into vital_groups from grouped g;

		return jsonb_build_object(
			'events', '[]'::jsonb, 'sales', '[]'::jsonb, 'vitalGroups', vital_groups, 'health', health
		);
	end if;

	with selected as (
		select e.* from analytics.events e
		where (p_mode = 'all' or e.name <> 'web_vital') and e.session_id in (
			select a.session_id from analytics.events a
			where a.occurred_at >= from_ts and a.occurred_at < until_ts and (p_mode = 'all' or a.name <> 'web_vital')
		)
		limit 20001
	)
	select case when count(*) <= 20000 then coalesce(jsonb_agg(
		jsonb_strip_nulls(jsonb_build_object(
			'session', session_id, 'at', occurred_at, 'name', name, 'path', path,
			'tour', tour, 'device', device, 'country', country, 'referrer', referrer,
			'channel', channel, 'campaign', campaign, 'metric', metric, 'value', value, 'reason', reason
		)) order by occurred_at
	), '[]'::jsonb) end into events from selected;
	if events is null then raise exception 'analytics_report_too_large'; end if;

	with selected as (
		select l.session_id, b.id, b.created_at, b.confirmed_at, b.currency, b.status, b.total, b.balance_amount,
			coalesce('/' || p.destination_slug || '/' || t.slug, p.key) as tour
		from public.bookings b
		join public.products p on p.id = b.product_id
		left join public.product_translations t on t.product_id = p.id and t.locale = 'es'
		left join analytics.links l on l.booking_id = b.id
		where (b.created_at >= from_ts and b.created_at < until_ts)
			or l.session_id in (
				select a.session_id from analytics.events a
				where a.occurred_at >= from_ts and a.occurred_at < until_ts and (p_mode = 'all' or a.name <> 'web_vital')
			)
		limit 10001
	)
	select case when count(*) <= 10000 then coalesce(jsonb_agg(
		jsonb_build_object(
			'tour', b.tour, 'created', b.created_at, 'confirmed', b.confirmed_at, 'status', b.status,
			'currency', upper(b.currency), 'total', b.total, 'balance', coalesce(b.balance_amount, 0)
		) || jsonb_strip_nulls(jsonb_build_object('session', b.session_id, 'channel', entry.channel))
		order by b.created_at
	), '[]'::jsonb) end into sales
	from selected b
	left join lateral (
		select e.channel from analytics.events e where e.session_id = b.session_id order by e.occurred_at limit 1
	) entry on true;
	if sales is null then raise exception 'analytics_report_too_large'; end if;

	select coalesce(jsonb_agg(to_jsonb(totals) order by currency), '[]'::jsonb) into payment_totals
	from (
		select upper(pm.currency) as currency,
			coalesce(sum(pm.amount) filter (where pm.kind = 'deposit'), 0) as paid,
			coalesce(sum(pm.amount) filter (where pm.kind = 'refund'), 0) as refunded
		from public.payments pm
		where pm.status = 'succeeded' and pm.kind in ('deposit', 'refund')
			and pm.created_at >= from_ts and pm.created_at < until_ts
		group by upper(pm.currency)
	) totals;

	return jsonb_build_object('events', events, 'sales', sales, 'payments', payment_totals, 'health', health);
end;
$$;

create function public.analytics_maintain()
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
	today date := (now() at time zone 'America/Santo_Domingo')::date;
	next_run_day_end date := today + 2;
	purge_before timestamptz := (next_run_day_end - 35)::timestamp at time zone 'America/Santo_Domingo';
begin
	if not pg_try_advisory_xact_lock(hashtextextended('analytics_maintain', 0)) then return; end if;
	with completed as (
		select (occurred_at at time zone 'America/Santo_Domingo')::date as day, session_id, occurred_at, name,
			row_number() over (partition by session_id order by occurred_at) as sequence
		from analytics.events where occurred_at < today::timestamp at time zone 'America/Santo_Domingo'
	), totals as (
		select day, min(occurred_at) first_at, max(occurred_at) last_at, count(*) event_count,
			count(distinct session_id) active_sessions, count(*) filter (where sequence = 1) started_sessions,
			count(*) filter (where name = 'page_view') views
		from completed group by day
	), counts as (
		select day, jsonb_object_agg(name, n) event_counts
		from (select day, name, count(*) n from completed group by day, name) events_by_name
		group by day
	), sales as (
		select (b.created_at at time zone 'America/Santo_Domingo')::date as day, upper(b.currency) as currency,
			count(*) bookings, sum(b.total) gross
		from analytics.links l join public.bookings b on b.id = l.booking_id
		where b.status in ('confirmed', 'completed', 'no_show')
		group by 1, 2
	), money as (
		select day, jsonb_object_agg(currency, jsonb_build_object('bookings', bookings, 'gross', gross)) amounts
		from sales group by day
	)
	insert into analytics.daily (day, first_at, last_at, event_count, active_sessions, started_sessions, views, event_counts, attributed_sales)
	select day, first_at, last_at, event_count, active_sessions, started_sessions, views, event_counts, coalesce(amounts, '{}'::jsonb)
	from totals join counts using (day) left join money using (day)
	on conflict (day) do update set
		first_at = excluded.first_at, last_at = excluded.last_at, event_count = excluded.event_count,
		active_sessions = excluded.active_sessions,
		started_sessions = case when excluded.day >= today - 1 then excluded.started_sessions else analytics.daily.started_sessions end,
		views = excluded.views, event_counts = excluded.event_counts,
		attributed_sales = excluded.attributed_sales;

	if exists (
		select from analytics.events e left join analytics.daily d on d.day = (e.occurred_at at time zone 'America/Santo_Domingo')::date
		where e.occurred_at < purge_before group by d.day, d.event_count, d.views
		having count(*) is distinct from d.event_count or count(*) filter (where e.name = 'page_view') is distinct from d.views
	) then
		raise exception 'analytics_rollup_failed';
	end if;

	delete from analytics.events where occurred_at < purge_before;
	delete from analytics.links l where l.linked_at < purge_before
		or not exists (select from analytics.events e where e.session_id = l.session_id);
	delete from analytics.daily where day < (next_run_day_end - interval '12 months')::date;
	insert into analytics.maintenance (last_run) values (now())
	on conflict (singleton) do update set last_run = excluded.last_run;
end;
$$;

revoke all on function public.analytics_check(), public.analytics_ingest(uuid, jsonb), public.analytics_link(uuid, uuid, text),
	public.analytics_report(date, date, text), public.analytics_recent(), public.analytics_maintain() from public, anon, authenticated;
grant execute on function public.analytics_check(), public.analytics_ingest(uuid, jsonb), public.analytics_link(uuid, uuid, text),
	public.analytics_report(date, date, text), public.analytics_recent(), public.analytics_maintain() to service_role;
