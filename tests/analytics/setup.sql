create role anon;
create role authenticated;
create role service_role;

create table public.products (
	id uuid primary key default gen_random_uuid(),
	key text not null unique,
	destination_slug text not null
);

create table public.product_translations (
	product_id uuid not null references public.products,
	locale text not null default 'es',
	slug text not null,
	primary key (product_id, locale)
);

create table public.bookings (
	id uuid primary key default gen_random_uuid(),
	product_id uuid not null references public.products,
	created_at timestamptz not null default now(),
	confirmed_at timestamptz,
	status text not null default 'pending_payment',
	total numeric not null,
	balance_amount numeric,
	currency text not null default 'USD'
);

create table public.payments (
	id uuid primary key default gen_random_uuid(),
	booking_id uuid not null references public.bookings,
	created_at timestamptz not null default now(),
	kind text not null,
	amount numeric not null,
	status text not null default 'succeeded',
	currency text not null default 'USD'
);

create table public.coupons (
	id uuid primary key default gen_random_uuid(),
	code text not null unique
);

alter table public.product_translations add column name text;
alter table public.bookings
	add column seats integer not null default 1,
	add column tour_date date not null default current_date,
	add column utm jsonb,
	add column has_insurance boolean not null default false,
	add column coupon_id uuid references public.coupons,
	add column stripe_checkout_session_id text,
	add column discount_total numeric not null default 0;
