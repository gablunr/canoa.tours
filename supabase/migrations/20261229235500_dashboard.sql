insert into analytics.test_bookings (booking_id)
select id from public.bookings where starts_with(stripe_checkout_session_id, 'cs_test_')
on conflict do nothing;

create function public.analytics_dashboard(p_from date, p_to date, p_coupons boolean default false)
returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog
as $$
declare
	start_ts timestamptz := p_from::timestamp at time zone 'America/Santo_Domingo';
	end_ts timestamptz := (p_to + 1)::timestamp at time zone 'America/Santo_Domingo';
	result jsonb;
begin
	if p_from is null or p_to is null or not isfinite(p_from) or not isfinite(p_to)
		or p_to - p_from not between 0 and 364 then raise exception 'analytics_invalid_period'; end if;

	if not exists (
		select from analytics.test_bookings x join public.bookings b on x.booking_id = b.id
		where b.created_at >= start_ts and b.created_at < end_ts or b.tour_date between p_from and p_to
	) and not exists (
		select from analytics.test_bookings x join public.payments pm on pm.booking_id = x.booking_id
		where pm.created_at >= start_ts and pm.created_at < end_ts
	) then return null; end if;

	with orders as materialized (
		select b.product_id, b.status, b.total, b.balance_amount, b.has_insurance, b.coupon_id, b.discount_total, b.seats,
			(b.created_at at time zone 'America/Santo_Domingo')::date as day,
			coalesce(nullif(b.utm->>'source',''),'direct') as source, nullif(b.utm->>'medium','') as medium, nullif(b.utm->>'campaign','') as campaign,
			b.status in ('confirmed','completed','no_show') as sold
		from public.bookings b where b.created_at >= start_ts and b.created_at < end_ts
			and not exists (select from analytics.test_bookings x where x.booking_id=b.id)
	), totals as (
		select count(*) as bookings_created, count(*) filter (where sold) as bookings_sold,
			coalesce(sum(total) filter (where sold),0) as gross_sales, coalesce(sum(seats) filter (where sold),0) as seats_sold,
			count(*) filter (where status = 'expired') as expired_count, count(*) filter (where status = 'cancelled') as cancelled_count,
			coalesce(sum(balance_amount) filter (where status='confirmed'),0) as balance_to_collect,
			avg(has_insurance::int) filter (where sold) as insurance_rate, avg(sold::int) as conversion_rate
		from orders
	), payments as (
		select coalesce(sum(amount) filter (where kind='deposit'),0) as deposits_collected,
			coalesce(sum(amount) filter (where kind='refund'),0) as refunds,
			coalesce(sum(amount) filter (where kind='no_show_charge'),0) as no_show_charges
		from public.payments pm where pm.created_at >= start_ts and pm.created_at < end_ts and pm.status='succeeded'
			and not exists (select from analytics.test_bookings x where x.booking_id=pm.booking_id)
	), bought as (
		select day, count(*) as bookings_sold, sum(total) as gross_sales from orders where sold group by day
	), departing as (
		select b.tour_date as day, sum(b.seats) as seats_departing from public.bookings b
		where b.tour_date between p_from and p_to and b.status in ('confirmed','completed','no_show')
			and not exists (select from analytics.test_bookings x where x.booking_id=b.id)
		group by b.tour_date
	), daily as (
		select day, coalesce(bookings_sold,0) as bookings_sold, coalesce(gross_sales,0) as gross_sales, coalesce(seats_departing,0) as seats_departing
		from (select p_from+n as day from generate_series(0,p_to-p_from) n) days
		left join bought using(day) left join departing using(day)
	), ranking as (
		select p.key as product_key, coalesce(t.name,p.key) as product_name, count(*) as bookings_sold, sum(o.total) as gross_sales, sum(o.seats) as seats_sold
		from orders o join public.products p on o.product_id=p.id
		left join public.product_translations t on t.product_id=p.id and t.locale='es'
		where o.sold group by p.key,t.name
	), sources as (
		select source, medium, campaign, count(*) as bookings_sold, sum(total) as gross_sales
		from orders where sold group by source, medium, campaign
	), coupons as (
		select c.code, count(*) as bookings_sold, sum(o.total) as gross_sales, sum(o.discount_total) as discount_total
		from orders o join public.coupons c on c.id=o.coupon_id where o.sold and p_coupons group by c.code
	)
	select jsonb_build_object(
		'summary', (select to_jsonb(t)||to_jsonb(p) from totals t cross join payments p),
		'dailySeries', (select jsonb_agg(d order by d.day) from daily d),
		'productRanking', coalesce((select jsonb_agg(r order by r.gross_sales desc,r.product_key) from ranking r),'[]'::jsonb),
		'sources', coalesce((select jsonb_agg(s order by s.gross_sales desc,s.source,s.medium,s.campaign) from sources s),'[]'::jsonb),
		'couponUsage', coalesce((select jsonb_agg(c order by c.gross_sales desc,c.code) from coupons c),'[]'::jsonb)
	) into result;
	return result;
end;
$$;

revoke all on function public.analytics_dashboard(date,date,boolean) from public, anon, authenticated;
grant execute on function public.analytics_dashboard(date,date,boolean) to service_role;
