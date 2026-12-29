alter table analytics.events add column source text check (source ~ '^[a-z0-9_-]{1,64}$');
alter table analytics.events drop constraint events_name_check;
alter table analytics.events add constraint events_name_check check (name in (
	'page_view', 'comparison_view', 'comparison_used', 'tour_selected', 'whatsapp_click',
	'date_selected', 'details_step', 'details_completed', 'payment_step', 'payment_ready', 'payment_submitted', 'checkout_error', 'web_vital'
));

create table analytics.test_bookings (
	booking_id uuid primary key references public.bookings(id) on delete cascade
);

create table analytics.booking_sources (
	booking_id uuid primary key references public.bookings(id) on delete cascade,
	day date not null,
	channel text not null,
	source text,
	campaign text,
	entry text not null,
	device text not null,
	country text
);

create table analytics.history (
	day date not null,
	kind text not null check (kind in ('session','tour','destination')),
	channel text not null,
	source text,
	campaign text,
	entry text not null,
	device text not null,
	country text,
	tour text,
	sessions bigint not null,
	viewed bigint not null,
	views bigint not null,
	whatsapp bigint not null,
	comparisons bigint not null,
	selected bigint not null,
	dates bigint not null,
	details bigint not null,
	completed bigint not null,
	payment bigint not null,
	ready bigint not null,
	converted bigint not null,
	finished bigint not null,
	errors jsonb not null
);
create index analytics_history_day on analytics.history (day);
alter table analytics.maintenance add column closed_through date;
alter table analytics.history enable row level security;
alter table analytics.test_bookings enable row level security;
alter table analytics.booking_sources enable row level security;
revoke all on analytics.history, analytics.test_bookings, analytics.booking_sources from public, anon, authenticated, service_role;

create function public.analytics_mark_test(p_booking uuid, p_test boolean)
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
	if p_booking is null or p_test is null then raise exception 'analytics_bad_marker'; end if;
	if p_test then
		insert into analytics.test_bookings values (p_booking) on conflict do nothing;
	else
		delete from analytics.test_bookings where booking_id = p_booking;
	end if;
end;
$$;

create function analytics.test_summary(start_ts timestamptz, end_ts timestamptz)
returns jsonb
language sql stable
set search_path = pg_catalog
as $$
	with orders as (
		select count(*) as bookings_sold, coalesce(sum(b.total), 0) as gross_sales,
			coalesce(sum(b.balance_amount) filter (where b.status = 'confirmed'), 0) as balance_to_collect
		from analytics.test_bookings t join public.bookings b on b.id = t.booking_id
		where b.created_at >= start_ts and b.created_at < end_ts and b.status in ('confirmed','completed','no_show')
	), payments as (
		select coalesce(sum(p.amount) filter (where p.kind = 'deposit'), 0) as deposits_collected,
			coalesce(sum(p.amount) filter (where p.kind = 'refund'), 0) as refunds
		from analytics.test_bookings t join public.payments p on p.booking_id = t.booking_id
		where p.created_at >= start_ts and p.created_at < end_ts and p.status = 'succeeded'
	)
	select to_jsonb(o) || to_jsonb(p) from orders o cross join payments p
$$;

create view analytics.entries as
select distinct on (session_id) session_id, (occurred_at at time zone 'America/Santo_Domingo')::date as day,
	channel, coalesce(source, referrer) as source, campaign, path as entry, device, country
from analytics.events
where name <> 'web_vital'
order by session_id, occurred_at, (name = 'page_view') desc, id;

revoke all on analytics.entries from public, anon, authenticated, service_role;

create function analytics.advance_stage(stage integer, event_name text)
returns integer
language sql immutable strict
set search_path = pg_catalog
as $$
	select case when stage + 1 = array_position(array[
		'page_view','date_selected','details_step','details_completed','payment_step','payment_ready'
	], event_name) then stage + 1 else stage end
$$;

create aggregate analytics.stage(text) (
	sfunc = analytics.advance_stage,
	stype = integer,
	initcond = '0'
);

create function analytics.rollup(start_day date, end_day date)
returns setof analytics.history
language sql stable
set search_path = pg_catalog
as $$
	with cohort as materialized (
		select * from analytics.entries where day between start_day and end_day
	), sold as (
		select distinct l.session_id, '/' || p.destination_slug || '/' || t.slug as tour
		from analytics.links l
		join public.bookings b on b.id = l.booking_id
		join public.products p on p.id = b.product_id
		join public.product_translations t on t.product_id = p.id and t.locale = 'es'
		where b.status in ('confirmed','completed','no_show')
			and not exists (select from analytics.test_bookings x where x.booking_id = b.id)
	), per_tour as (
		select e.session_id, e.tour,
			analytics.stage(e.name order by e.occurred_at,
				array_position(array['page_view','date_selected','details_step','details_completed','payment_step','payment_ready'],e.name), e.id)
				filter (where e.path = e.tour) as stage,
			count(*) filter (where e.name = 'page_view') as views,
			bool_or(e.name = 'whatsapp_click') as whatsapp,
			bool_or(e.name = 'comparison_used') as comparisons,
			bool_or(e.name = 'tour_selected') as selected,
			count(*) filter (where e.reason = 'availability') as availability,
			count(*) filter (where e.reason = 'pickup') as pickup,
			count(*) filter (where e.reason = 'quote') as quote,
			count(*) filter (where e.reason = 'booking_create') as booking_create,
			count(*) filter (where e.reason = 'payment_load') as payment_load,
			count(*) filter (where e.reason = 'payment_confirm') as payment_confirm
		from analytics.events e join cohort c using (session_id)
		where e.name <> 'web_vital'
		group by e.session_id, e.tour
	), journeys as (
		select p.session_id, dim.kind, dim.tour,
			max(p.stage) as stage, sum(p.views) as views,
			bool_or(p.whatsapp) as whatsapp, bool_or(p.comparisons) as comparisons, bool_or(p.selected) as selected,
			bool_or(p.stage > 0 and s.session_id is not null) as converted,
			bool_or(p.stage = 6 and s.session_id is not null) as finished,
			sum(p.availability) as availability, sum(p.pickup) as pickup, sum(p.quote) as quote,
			sum(p.booking_create) as booking_create, sum(p.payment_load) as payment_load, sum(p.payment_confirm) as payment_confirm
		from per_tour p left join sold s using (session_id,tour)
		cross join lateral (values
			('session',null::text), ('tour',p.tour), ('destination','/' || split_part(p.tour,'/',2))
		) dim(kind,tour)
		where dim.kind = 'session' or p.tour is not null
		group by p.session_id, dim.kind, dim.tour
	)
	select c.day, j.kind, c.channel, c.source, c.campaign, c.entry, c.device, c.country, j.tour,
		count(*) filter (where j.kind = 'session' or j.stage > 0), count(*) filter (where j.stage > 0), sum(j.views)::bigint,
		count(*) filter (where whatsapp), count(*) filter (where comparisons), count(*) filter (where selected),
		count(*) filter (where stage >= 2), count(*) filter (where stage >= 3), count(*) filter (where stage >= 4),
		count(*) filter (where stage >= 5), count(*) filter (where stage >= 6), count(*) filter (where converted), count(*) filter (where finished),
		jsonb_strip_nulls(jsonb_build_object(
			'availability',nullif(sum(availability),0), 'pickup',nullif(sum(pickup),0), 'quote',nullif(sum(quote),0),
			'booking_create',nullif(sum(booking_create),0), 'payment_load',nullif(sum(payment_load),0), 'payment_confirm',nullif(sum(payment_confirm),0)
		))
	from journeys j join cohort c using (session_id)
	group by c.day,j.kind,c.channel,c.source,c.campaign,c.entry,c.device,c.country,j.tour
$$;

create function public.analytics_history(p_from date, p_to date)
returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog
as $$
declare
	start_ts timestamptz := p_from::timestamp at time zone 'America/Santo_Domingo';
	end_ts timestamptz := (p_to + 1)::timestamp at time zone 'America/Santo_Domingo';
	closed date := (select closed_through from analytics.maintenance);
	result jsonb;
begin
	if p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to)
		or p_to - p_from not between 0 and 364 then
		raise exception 'analytics_invalid_period';
	end if;
	with traffic as (
		select * from analytics.history where day between p_from and p_to
		union all
		select * from analytics.rollup(greatest(p_from,closed+1),p_to)
	), amounts as (
		select b.id as booking_id, (b.created_at at time zone 'America/Santo_Domingo')::date as day,
			upper(b.currency) as currency, (b.status <> 'pending_payment')::int as bookings,
			(b.status = 'pending_payment')::int as pending,
			case when b.status <> 'pending_payment' then b.total else 0 end as total,
			case when b.status = 'confirmed' then coalesce(b.balance_amount,0) else 0 end as balance,
			0::numeric as paid, 0::numeric as refunded
		from public.bookings b
		where b.created_at >= start_ts and b.created_at < end_ts and b.status in ('confirmed','completed','no_show','pending_payment')
		union all
		select pm.booking_id, (pm.created_at at time zone 'America/Santo_Domingo')::date,
			upper(pm.currency), 0, 0, 0, 0,
			case when pm.kind = 'deposit' then pm.amount else 0 end,
			case when pm.kind = 'refund' then pm.amount else 0 end
		from public.payments pm
		where pm.created_at >= start_ts and pm.created_at < end_ts and pm.status = 'succeeded' and pm.kind in ('deposit','refund')
	), attributed as (
		select a.day, a.currency, a.bookings, a.pending, a.total, a.balance, a.paid, a.refunded,
			coalesce('/' || p.destination_slug || '/' || t.slug, p.key) as tour,
			case when f.booking_id is null then c.channel else f.channel end as channel,
			case when f.booking_id is null then c.source else f.source end as source,
			case when f.booking_id is null then c.campaign else f.campaign end as campaign,
			case when f.booking_id is null then c.entry else f.entry end as entry,
			case when f.booking_id is null then c.device else f.device end as device,
			case when f.booking_id is null then c.country else f.country end as country
		from amounts a join public.bookings b on b.id = a.booking_id
		join public.products p on p.id = b.product_id
		left join public.product_translations t on t.product_id = p.id and t.locale = 'es'
		left join analytics.booking_sources f on f.booking_id = a.booking_id
		left join analytics.links l on l.booking_id = a.booking_id
		left join analytics.entries c on c.session_id = l.session_id
		where not exists (select from analytics.test_bookings x where x.booking_id = a.booking_id)
	), report_rows as (
		select r.*, null::text as currency, 0 as bookings, 0 as pending, 0 as total, 0 as balance, 0 as paid, 0 as refunded from traffic r
		union all
		select day, 'sale', channel, source, campaign, entry, device, country, tour,
			0,0,0,0,0,0,0,0,0,0,0,0,0,'{}'::jsonb,
			currency, sum(bookings), sum(pending), sum(total), sum(balance), sum(paid), sum(refunded)
		from attributed
		group by day,channel,source,campaign,entry,device,country,tour,currency
		limit 40001
	)
	select case when count(*) <= 40000 then coalesce(jsonb_agg(to_jsonb(r) order by day,kind),'[]'::jsonb) end
	into result from report_rows r;
	if result is null then raise exception 'analytics_report_too_large'; end if;
	return jsonb_build_object('rows', result, 'health', analytics.health() || jsonb_build_object('previous',null),
		'testSummary', analytics.test_summary(start_ts,end_ts));
end;
$$;

revoke all on function analytics.test_summary(timestamptz,timestamptz), analytics.advance_stage(integer,text),
	analytics.stage(text), analytics.rollup(date,date) from public, anon, authenticated, service_role;
revoke all on function public.analytics_history(date,date), public.analytics_mark_test(uuid,boolean) from public, anon, authenticated;
grant execute on function public.analytics_history(date,date), public.analytics_mark_test(uuid,boolean) to service_role;

create or replace function public.analytics_ingest(p_session uuid, p_events jsonb)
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
		session_id, id, occurred_at, name, path, tour, device, country, referrer, channel, source, campaign, metric, value, reason
	)
	select distinct on ((e->>'id')::uuid) p_session, (e->>'id')::uuid, (e->>'at')::timestamptz,
		e->>'name', e->>'path', e->>'tour', e->>'device', e->>'country', e->>'referrer',
		e->>'channel', e->>'source', e->>'campaign', e->>'metric', (e->>'value')::double precision, e->>'reason'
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

create or replace function public.analytics_report(p_from date, p_to date, p_mode text default 'all')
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
			'channel', channel, 'source', coalesce(source,referrer), 'campaign', campaign, 'metric', metric, 'value', value, 'reason', reason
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
		where not exists (select from analytics.test_bookings x where x.booking_id = b.id)
			and ((b.created_at >= from_ts and b.created_at < until_ts)
			or l.session_id in (
				select a.session_id from analytics.events a
				where a.occurred_at >= from_ts and a.occurred_at < until_ts and (p_mode = 'all' or a.name <> 'web_vital')
			))
		limit 10001
	)
	select case when count(*) <= 10000 then coalesce(jsonb_agg(
		jsonb_build_object(
			'tour', b.tour, 'created', b.created_at, 'confirmed', b.confirmed_at, 'status', b.status,
			'currency', upper(b.currency), 'total', b.total, 'balance', coalesce(b.balance_amount, 0)
		) || jsonb_strip_nulls(jsonb_build_object(
			'session', b.session_id, 'channel', entry.channel, 'source', entry.source,
			'entry', entry.path, 'campaign', entry.campaign
		))
		order by b.created_at
	), '[]'::jsonb) end into sales
	from selected b
	left join lateral (
		select e.channel, coalesce(e.source, e.referrer) as source, e.path, e.campaign
		from analytics.events e where e.session_id = b.session_id
		order by e.occurred_at, (e.name = 'page_view') desc, e.id limit 1
	) entry on true;
	if sales is null then raise exception 'analytics_report_too_large'; end if;

	select coalesce(jsonb_agg(to_jsonb(totals) order by currency), '[]'::jsonb) into payment_totals
	from (
		select upper(pm.currency) as currency,
			coalesce(sum(pm.amount) filter (where pm.kind = 'deposit'), 0) as paid,
			coalesce(sum(pm.amount) filter (where pm.kind = 'refund'), 0) as refunded
		from public.payments pm
		where not exists (select from analytics.test_bookings x where x.booking_id = pm.booking_id)
			and pm.status = 'succeeded' and pm.kind in ('deposit', 'refund')
			and pm.created_at >= from_ts and pm.created_at < until_ts
		group by upper(pm.currency)
	) totals;

	return jsonb_build_object('events', events, 'sales', sales, 'testSummary', analytics.test_summary(from_ts,until_ts), 'payments', payment_totals, 'health', health);
end;
$$;

create or replace function public.analytics_maintain()
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
	today date := (now() at time zone 'America/Santo_Domingo')::date;
	next_run_day_end date := today + 2;
	purge_before timestamptz := (next_run_day_end - 35)::timestamp at time zone 'America/Santo_Domingo';
	cutoff date := today - 31;
	closed date;
begin
	if not pg_try_advisory_xact_lock(hashtextextended('analytics_maintain', 0)) then return; end if;
	select closed_through into closed from analytics.maintenance;
	if closed is null or closed < cutoff then
		insert into analytics.history
		select * from analytics.rollup(greatest(closed+1,(today - interval '12 months')::date),cutoff);
		insert into analytics.booking_sources (booking_id,day,channel,source,campaign,entry,device,country)
		select l.booking_id,c.day,c.channel,c.source,c.campaign,c.entry,c.device,c.country
		from analytics.links l join analytics.entries c using (session_id)
		join public.bookings b on b.id = l.booking_id
		where c.day <= cutoff
		on conflict (booking_id) do nothing;
		insert into analytics.maintenance(closed_through) values (cutoff)
		on conflict (singleton) do update set closed_through = excluded.closed_through;
	end if;
	delete from analytics.history where day < (today - interval '12 months')::date;
	delete from analytics.booking_sources where day < (today - interval '12 months')::date;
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
			and not exists (select from analytics.test_bookings x where x.booking_id = b.id)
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
	delete from analytics.daily where day < (today - interval '12 months')::date;
	insert into analytics.maintenance (last_run) values (now())
	on conflict (singleton) do update set last_run = excluded.last_run;
end;
$$;
