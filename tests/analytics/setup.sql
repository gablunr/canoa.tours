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
