import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { aggregate, type Dataset } from './aggregate';

const testSchema = new URL('../../../tests/analytics/setup.sql', import.meta.url);
const migration = new URL('../../../supabase/migrations/20261229220000_analytics.sql', import.meta.url);
const historyMigration = new URL('../../../supabase/migrations/20261229230000_history.sql', import.meta.url);
const dashboardMigration = new URL('../../../supabase/migrations/20261229235500_dashboard.sql', import.meta.url);
const id = () => crypto.randomUUID();
const tour = '/isla-saona/first-class';
const minute = 60_000;
const session = id();
const product = id();
const booking = id();
const db = new PGlite();

const event = (name = 'page_view', offset = 0) => ({
	id: id(), name, at: new Date(Date.now() + offset).toISOString(),
	path: tour, tour, channel: 'search', device: 'mobile',
});

const ingest = (events: unknown[], key = session) =>
	db.query('select public.analytics_ingest($1, $2)', [key, JSON.stringify(events)]);

const link = (path = tour, key = session) =>
	db.query('select public.analytics_link($1, $2, $3)', [key, booking, path]);

async function report() {
	const response = await db.query<{ data: Dataset }>('select public.analytics_report(current_date - 2, current_date + 1) data');
	return response.rows[0].data;
}

beforeAll(async () => {
	await db.exec(await readFile(testSchema, 'utf8'));
	await db.exec(await readFile(migration, 'utf8'));
	await db.exec(await readFile(historyMigration, 'utf8'));
	await db.exec(await readFile(dashboardMigration, 'utf8'));
	await db.exec(await readFile(new URL('../../../supabase/migrations/20261229234000_search_console.sql', import.meta.url), 'utf8'));
	await db.query("insert into public.products (id, key, destination_slug) values ($1, 'saona/first-class', 'isla-saona')", [product]);
	await db.query("insert into public.product_translations (product_id,slug) values ($1,'first-class')", [product]);
}, 30000);

beforeEach(async () => {
	await db.exec('reset role; truncate analytics.test_bookings, analytics.booking_sources, analytics.history, analytics.events, analytics.links, analytics.daily, analytics.maintenance, public.bookings, public.payments');
});

afterAll(async () => db.close());

describe('Analítica privada de Supabase', () => {
	it('cierra las tablas a los roles de API y permite las funciones exclusivamente al servidor', async () => {
		for (const role of ['anon', 'authenticated', 'service_role']) {
			await db.exec('set role ' + role);
			for (const table of ['events', 'links', 'daily', 'maintenance', 'test_bookings', 'history', 'booking_sources', 'entries']) {
				await expect(db.query('select * from analytics.' + table)).rejects.toThrow('permission denied');
			}
			if (role !== 'service_role') {
				await expect(ingest([event()])).rejects.toThrow('permission denied');
				await expect(report()).rejects.toThrow('permission denied');
				await expect(db.query('select public.analytics_dashboard(current_date,current_date)')).rejects.toThrow('permission denied');
				await expect(db.query('select public.analytics_history(current_date,current_date)')).rejects.toThrow('permission denied');
				await expect(db.query('select public.analytics_mark_test($1,true)', [booking])).rejects.toThrow('permission denied');
				await expect(db.query("select public.analytics_report(current_date,current_date,'vitals')")).rejects.toThrow('permission denied');
				await expect(db.query('select public.analytics_recent()')).rejects.toThrow('permission denied');
				await expect(link()).rejects.toThrow('permission denied');
				await expect(db.query('select public.analytics_check()')).rejects.toThrow('permission denied');
				await expect(db.query('select public.analytics_maintain()')).rejects.toThrow('permission denied');
			}
			await db.exec('reset role');
		}
		await db.exec('set role service_role');
		expect(await report()).toMatchObject({ events: [], sales: [], health: { first: null, last: null } });
		await ingest([event()]);
		await db.query('select public.analytics_maintain()');
		const data = await report();
		expect(data.events).toHaveLength(1);
		expect(data.health.bytes).toBeGreaterThan(0);
		expect(data.health.aggregated).toBeTruthy();
	});

	it('comprueba la escritura sin generar visitas, ventas ni fechas de cobertura artificiales', async () => {
		await db.exec('set role service_role; select public.analytics_check();');
		const data = await report();
		expect(data.health.checked).toBeTruthy();
		expect(data).toMatchObject({ events: [], sales: [], health: { first: null, last: null, aggregated: null } });
		await db.exec('select public.analytics_maintain();');
		const result = await report();
		expect(result.health.checked).toBe(data.health.checked);
		expect(result.health.aggregated).toBeTruthy();
	});

	it('deduplica reintentos, conserva la medición más reciente y devuelve solo el contrato de eventos', async () => {
		const view = { ...event('page_view', -3 * minute), unexpected: 'no conservar' };
		const lcp = { ...event('web_vital', -2 * minute), metric: 'LCP', value: 2250 };
		const select = { ...event('tour_selected'), path: '/isla-saona', reason: 'comparison' };
		await ingest([view, view, lcp, select]);
		await ingest([view, { ...lcp, at: new Date().toISOString(), value: 2390 }, select]);
		await ingest([lcp]);
		const data = await report();
		expect(data.events).toHaveLength(3);
		expect(data.events.find((item) => item.name === 'web_vital')?.value).toBe(2390);
		expect(JSON.stringify(data.events)).not.toContain('no conservar');
		expect(JSON.stringify(data.events)).not.toContain(view.id);
	});

	it('rechaza fechas, tamaños y formas fuera del contrato sin guardar parcialmente el lote', async () => {
		await expect(ingest([])).rejects.toThrow('analytics_bad_batch');
		await expect(ingest(Array.from({ length: 33 }, () => event()))).rejects.toThrow('analytics_bad_batch');
		await expect(ingest([event('page_view', -31 * minute)])).rejects.toThrow('analytics_bad_batch');
		await expect(ingest([event('page_view', 3 * minute)])).rejects.toThrow('analytics_bad_batch');
		for (const changes of [{ name: 'confirmed' }, { path: '/account/secret' }, { path: '/?email=private' }, { reason: 'phone' }]) {
			await expect(ingest([event(), { ...event(), ...changes }])).rejects.toThrow('check constraint');
		}
		expect((await report()).events).toEqual([]);
		await expect(db.query('select public.analytics_report(current_date - 31, current_date)')).rejects.toThrow('analytics_invalid_period');
		await expect(db.query('select public.analytics_report(current_date, current_date - 1)')).rejects.toThrow('analytics_invalid_period');
	});

	it('limita el volumen por sesión sin bloquear una retransmisión legítima', async () => {
		let batch;
		for (let i = 0; i < 10; i++) {
			batch = Array.from({ length: 30 }, () => event());
			await ingest(batch);
		}
		await ingest(batch!);
		await expect(ingest([event()])).rejects.toThrow('analytics_session_limit');
		await ingest([event()], id());
		expect((await report()).events).toHaveLength(301);
	});

	it('reduce la actividad reciente al último evento por sesión sin exponer ventas', async () => {
		await db.exec('set role service_role');
		await ingest([event('page_view', -3 * minute), event('date_selected')]);
		await ingest([event('page_view', -6 * minute)], id());
		const { rows } = await db.query<{ data: Dataset }>('select public.analytics_recent() data');
		expect(rows[0].data.events).toMatchObject([{ session, name: 'date_selected', path: tour }]);
		expect(rows[0].data.sales).toEqual([]);
	});

	it('separa ventas y actividad de las muestras exactas de cada página, dispositivo y métrica', async () => {
		await db.query('insert into public.bookings (id, product_id, total) values ($1,$2,149)', [booking, product]);
		await db.exec('set role service_role');
		const last = new Date(Date.now() - minute).toISOString();
		await ingest([
			event('page_view', -5 * minute),
			{ ...event('web_vital', -4 * minute), metric: 'LCP', value: 2055 },
			{ ...event('web_vital', -3 * minute), metric: 'LCP', value: 2055 },
			{ ...event('web_vital'), at: last, metric: 'LCP', value: 1002 },
			{ ...event('web_vital'), metric: 'LCP', value: 1919, device: 'desktop' },
			{ ...event('web_vital'), metric: 'LCP', value: 1500, path: '/', tour: null },
			{ ...event('web_vital'), metric: 'CLS', value: 0 },
			event('date_selected'),
		]);
		await link();
		const mode = async (value: string) => {
			const { rows } = await db.query<{ data: Dataset }>(
				'select public.analytics_report(current_date - 2,current_date + 1,$1) data', [value],
			);
			return rows[0].data;
		};
		const all = await report();
		expect((await mode('all')).events).toHaveLength(8);
		const traffic = await mode('traffic');
		expect(traffic.events.map((row) => row.name)).toEqual(['page_view', 'date_selected']);
		expect(traffic.sales).toMatchObject([{ session, total: 149 }]);
		expect(traffic.health).toEqual(all.health);
		const vitals = await mode('vitals');
		expect(vitals.events).toEqual([]);
		expect(vitals.sales).toEqual([]);
		expect(vitals.health).toEqual(all.health);
		expect(vitals.vitalGroups).toMatchObject([
			{ path: '/', device: 'mobile', metric: 'LCP', samples: [1500] },
			{ path: tour, device: 'desktop', metric: 'LCP', samples: [1919] },
			{ path: tour, device: 'mobile', metric: 'CLS', samples: [0] },
			{ path: tour, device: 'mobile', metric: 'LCP', samples: [2055, 2055, 1002] },
		]);
		expect(Date.parse(vitals.vitalGroups![3].last)).toBe(Date.parse(last));
		expect(JSON.stringify(vitals.vitalGroups)).not.toContain(session);
		await expect(mode('other')).rejects.toThrow('analytics_invalid_mode');
	});

	it('filtra las métricas por fecha antes de aplicar el límite de tráfico', async () => {
		await db.query(`insert into analytics.events (session_id,id,name,path,occurred_at,channel,device,metric,value)
			select $1,gen_random_uuid(),'web_vital','/',current_date - 1 + time '04:00:00','search','mobile','FCP',900
			from generate_series(1,20001)`, [session]);
		await db.query(`insert into analytics.events (session_id,id,name,path,occurred_at,channel,device,metric,value)
			values ($1,gen_random_uuid(),'web_vital','/',current_date - 1 + time '03:59:59','search','mobile','FCP',999),
				($1,gen_random_uuid(),'web_vital','/',current_date + time '04:00:00','search','mobile','FCP',998),
				($1,gen_random_uuid(),'page_view','/',current_date - 1 + time '04:00:00','search','mobile',null,null)`, [session]);
		const query = (mode: string) => db.query<{ data: Dataset }>(
			'select public.analytics_report(current_date - 1,current_date - 1,$1) data', [mode],
		);
		await expect(query('all')).rejects.toThrow('analytics_report_too_large');
		expect((await query('traffic')).rows[0].data.events).toMatchObject([{ name: 'page_view' }]);
		const { samples } = (await query('vitals')).rows[0].data.vitalGroups![0];
		expect(samples).toHaveLength(20001);
		expect(new Set(samples)).toEqual(new Set([900]));
	}, 15000);

	it('compara días cerrados consecutivos sin contar dos veces las sesiones que cruzan medianoche', async () => {
		const previous = async () => {
			const { rows } = await db.query<{ prior: unknown }>(`
				with local_day as (select (now() at time zone 'America/Santo_Domingo')::date as today)
				select public.analytics_report(today - 6, today) #> '{health,previous}' as prior from local_day
			`);
			return rows[0].prior;
		};
		await db.query(`insert into analytics.events (session_id,id,name,path,occurred_at,channel,device)
			select case when n in (7,8) then $1::uuid else gen_random_uuid() end,gen_random_uuid(),'page_view','/',
				now() - make_interval(days => n),'direct','desktop'
			from generate_series(0,15) as n`, [session]);
		expect(await previous()).toBeNull();
		await db.query('select public.analytics_maintain()');
		expect(await previous()).toEqual({ sessions: 7, views: 7, currentSessions: 6, currentViews: 7 });
		await db.query('delete from analytics.daily where day = (select max(day) from analytics.daily)');
		expect(await previous()).toBeNull();
	});

	it('valida la ficha, conserva la primera atribución y concilia pagos y devoluciones por moneda', async () => {
		await db.query('insert into public.bookings (id, product_id, total) values ($1,$2,149)', [booking, product]);
		await db.query('insert into public.bookings (product_id, total) values ($1,65)', [product]);
		await expect(link()).rejects.toThrow('analytics_unmatched_booking');
		await ingest([event()]);
		await expect(link('/samana/3-maravillas')).rejects.toThrow('analytics_unmatched_booking');
		await db.exec('set role service_role');
		await link();
		await link();
		const duplicate = id();
		await ingest([event()], duplicate);
		await link(tour, duplicate);
		let result = await report();
		expect(result.sales.find((sale) => sale.total === 149)).toMatchObject({ session, confirmed: null, channel: 'search' });
		expect(result.sales.find((sale) => sale.total === 65)).not.toHaveProperty('session');
		await db.exec('reset role');
		await db.query("update public.bookings set status = 'confirmed', confirmed_at = now() where id = $1", [booking]);
		await db.query(`insert into public.payments (booking_id, kind, amount, status, currency) values
			($1,'deposit',39,'succeeded','USD'), ($1,'balance',110,'succeeded','usd'),
			($1,'refund',25,'succeeded','USD'), ($1,'refund',25,'pending','USD'),
			($1,'deposit',50,'failed','USD'), ($1,'refund',50,'succeeded','EUR')`, [booking]);
		result = await report();
		expect(result.sales).toHaveLength(2);
		expect(result.sales.find((sale) => sale.total === 149)).toMatchObject({ session, tour, confirmed: expect.any(String) });
		expect(result.payments).toEqual([{ currency: 'EUR', paid: 0, refunded: 50 }, { currency: 'USD', paid: 39, refunded: 25 }]);
		expect(JSON.stringify(result.sales)).not.toContain(booking);
	});

	it('cuenta los pagos del periodo aunque la reserva sea anterior y descarta pagos posteriores', async () => {
		await db.query(`insert into public.bookings (id,product_id,total,created_at,status,confirmed_at)
			values ($1,$2,99,now() - interval '20 days','confirmed',now())`, [booking, product]);
		await db.query(`insert into public.payments (booking_id,kind,amount,created_at) values
			($1,'deposit',39,now()), ($1,'refund',25,now() + interval '10 days')`, [booking]);
		const result = await report();
		expect(result.sales).toHaveLength(0);
		expect(result.payments).toEqual([{ currency: 'USD', paid: 39, refunded: 0 }]);
	});

	it('conserva la entrada de la sesión cuando cruza la medianoche de República Dominicana', async () => {
		await db.query(`insert into analytics.events (session_id,id,name,path,occurred_at,channel,device)
			values ($1,gen_random_uuid(),'page_view','/',current_date - 1 + time '03:59:59','direct','desktop'),
				($1,gen_random_uuid(),'page_view','/isla-saona',current_date - 1 + time '04:00:00','direct','desktop'),
				($2,gen_random_uuid(),'page_view','/samana',current_date - 1 + time '03:59:59','direct','desktop')`, [session, id()]);
		const result = await db.query<{ data: Dataset }>('select public.analytics_report(current_date - 1,current_date - 1) data');
		expect(result.rows[0].data.events.map((row) => row.path)).toEqual(['/', '/isla-saona']);
	});

	it('reconcilia diez sesiones, dos conversiones y otra venta sin atribución desde las tablas hasta el panel', async () => {
		for (let i = 0; i < 10; i++) {
			const key = id();
			const batch = [event('page_view', -10000)];
			if (i < 6) batch.push(event('date_selected', -9000));
			if (i < 4) batch.push(event('details_step', -8000), event('details_completed', -7500), event('payment_step', -7000), event('payment_ready', -6000));
			await ingest(batch, key);
			await ingest(batch, key);
			if (i >= 3) continue;
			const order = id();
			await db.query('insert into public.bookings (id,product_id,total,balance_amount) values ($1,$2,100,75)', [order, product]);
			if (i < 2) await db.query('select public.analytics_link($1,$2,$3)', [key, order, tour]);
			await db.query("update public.bookings set status = 'confirmed', confirmed_at = now() where id = $1", [order]);
			await db.query("insert into public.payments (booking_id,kind,amount) values ($1,'deposit',25)", [order]);
		}
		const dashboard = aggregate(await report(), {
			now: Date.now() + 1000, params: new URLSearchParams(), tours: new Map([[tour, 'First Class']]),
			summary: { bookings_sold: 3, gross_sales: 300, deposits_collected: 75, balance_to_collect: 225, refunds: 0 },
			status: 'ok', diagnostics: { rejected: 0, failures: 0 },
		});
		expect(dashboard.funnel.map((row) => row.value)).toEqual([10, 6, 4, 4, 4, 4, 2]);
		expect(dashboard.sessions).toBe(10);
		expect(dashboard.converted / dashboard.sessions).toBe(0.2);
		expect(dashboard.sales).toMatchObject({ bookings: 3, linked: 2, unattributed: 1, total: 300, paid: 75, reconciled: true });
		expect(dashboard.channels).toEqual([
			expect.objectContaining({ sessions: 10, bookings: 2, total: 200 }),
			expect.objectContaining({ label: 'Sin atribución', bookings: 1, total: 100 }),
		]);
	});

	it('consolida y purga de forma idempotente sin tocar las reservas', async () => {
		await db.query("insert into public.bookings (id,product_id,total,status,created_at,confirmed_at) values ($1,$2,149,'confirmed',now() - interval '40 days',now() - interval '39 days')", [booking, product]);
		await db.query('insert into analytics.links (booking_id, session_id) values ($1,$2)', [booking, session]);
		await db.query(`insert into analytics.events (session_id,id,name,path,occurred_at,device,channel)
			values ($1,gen_random_uuid(),'page_view','/',now() - interval '40 days','mobile','search'),
				($1,gen_random_uuid(),'page_view','/',now() - interval '13 months','mobile','search'),
				($2,gen_random_uuid(),'page_view','/',now() - interval '10 days','mobile','search')`, [session, id()]);
		for (let i = 0; i < 2; i++) {
			await db.query('select public.analytics_maintain()');
			const days = await db.query('select views::int, attributed_sales from analytics.daily order by day');
			expect(days.rows).toEqual([{ views: 1, attributed_sales: { USD: { gross: 149, bookings: 1 } } }, { views: 1, attributed_sales: {} }]);
			expect((await db.query('select * from analytics.events')).rows).toHaveLength(1);
			expect((await db.query('select * from analytics.links')).rows).toHaveLength(0);
			expect((await db.query('select * from public.bookings')).rows).toHaveLength(1);
		}
	});
});

type HistoricalData = {
	health: { first: string | null };
	rows: { kind: string; tour: string | null; bookings: number; sessions: number; converted: number; paid: number; refunded: number }[];
	testSummary: unknown;
};

async function history(days = 365) {
	const { rows } = await db.query<{ data: HistoricalData }>(`
		with d as (select (now() at time zone 'America/Santo_Domingo')::date as today)
		select public.analytics_history(today - $1::int + 1,today) as data from d
	`, [days]);
	return rows[0].data;
}

describe('Histórico de tráfico y ventas', () => {
	it('cierra días por sesión sin duplicar excursiones ni conservar identificadores en el resultado', async () => {
		await db.query("insert into public.bookings (id,product_id,total,status,balance_amount) values ($1,$2,149,'confirmed',119)", [booking, product]);
		await ingest([
			{ ...event('page_view', -12000), path: '/guias/entrada', tour: undefined, source: 'google', campaign: 'diciembre', country: 'ES' },
			event('page_view', -11000), event('date_selected', -10000), event('details_step', -9000),
			event('details_completed', -8000), event('payment_step', -7000), event('payment_ready', -6000), event('payment_submitted', -5500),
			{ ...event('checkout_error', -5000), reason: 'payment_confirm' },
			{ ...event('page_view', -4000), tour: '/isla-saona/privada', path: '/isla-saona/privada' },
		]);
		await link();
		await db.exec(`update analytics.events set occurred_at = occurred_at - interval '100 days';
			update public.bookings set created_at = created_at - interval '100 days';`);
		await db.query("insert into public.payments (booking_id,kind,amount) values ($1,'deposit',30),($1,'refund',10)", [booking]);
		await db.exec('set role service_role');
		await expect(history(366)).rejects.toThrow('analytics_invalid_period');
		expect((await history(90)).rows).toMatchObject([{ kind: 'sale', bookings: 0, paid: 30, refunded: 10 }]);
		for (let i = 0; i < 3; i++) {
			const { rows, health } = await history();
			expect(health.first).toBeTruthy();
			expect(rows.find((r) => r.kind === 'session')).toMatchObject({
				channel: 'search', source: 'google', campaign: 'diciembre', entry: '/guias/entrada', country: 'ES',
				views: 3, sessions: 1, viewed: 1, converted: 1, finished: 1, errors: { payment_confirm: 1 },
			});
			expect(rows.filter((r) => r.kind === 'tour')).toHaveLength(2);
			expect(rows.filter((r) => r.kind === 'destination')).toMatchObject([{ tour: '/isla-saona', sessions: 1, views: 2, converted: 1 }]);
			expect(rows.find((r) => r.tour === tour && r.kind === 'tour')).toMatchObject({ dates: 1, details: 1, completed: 1, payment: 1, ready: 1, finished: 1 });
			expect(rows.find((r) => r.kind === 'sale' && r.bookings)).toMatchObject({ source: 'google', entry: '/guias/entrada', bookings: 1, balance: 119, total: 149 });
			expect(JSON.stringify(rows)).not.toContain(session);
			expect(JSON.stringify(rows)).not.toContain(booking);
			await db.exec('select public.analytics_maintain()');
		}
		await db.exec('reset role');
		expect((await db.query('select from analytics.events')).rows).toHaveLength(0);
		expect((await db.query('select from analytics.links')).rows).toHaveLength(0);
		await db.exec("update public.bookings set status = 'cancelled'");
		expect((await history()).rows.filter((r) => r.bookings > 0)).toEqual([]);
	});

	it('omite las pruebas por marca explícita y conserva las operaciones reales sin atribución', async () => {
		await db.query("insert into public.bookings (id,product_id,total,status,balance_amount) values ($1,$2,149,'confirmed',119)", [booking, product]);
		await db.query("insert into public.bookings (product_id,total,status) values ($1,149,'confirmed')", [product]);
		await db.query("insert into public.payments (booking_id,kind,amount) values ($1,'deposit',30),($1,'refund',10)", [booking]);
		await db.exec('set role service_role');
		for (let i = 0; i < 2; i++) await db.query('select public.analytics_mark_test($1,true)', [booking]);
		const testSummary = { bookings_sold: 1, gross_sales: 149, balance_to_collect: 119, deposits_collected: 30, refunds: 10 };
		expect(await report()).toMatchObject({ sales: [{ total: 149 }], payments: [], testSummary });
		expect(await history()).toMatchObject({ rows: [{ kind: 'sale', channel: null, bookings: 1, total: 149, paid: 0, refunded: 0 }], testSummary });
		await db.query('select public.analytics_mark_test($1,false)', [booking]);
		expect((await report()).sales).toHaveLength(2);
		expect((await history()).rows).toMatchObject([{ bookings: 2, total: 298, paid: 30, refunded: 10 }]);
	});
});

describe('Resumen comercial sin pruebas', () => {
	it('solo reagrupa si existen pruebas, conserva las fechas de cobro y respeta permisos de cupones', async () => {
		const real = id();
		const coupon = id();
		const dashboard = async (includeCoupons = false) => (await db.query<{ data: unknown }>(
			'select public.analytics_dashboard(current_date-2,current_date+1,$1) as data', [includeCoupons],
		)).rows[0].data;
		await db.query("insert into public.coupons(id,code) values ($1,'OFERTA')", [coupon]);
		await db.query(`insert into public.bookings(id,product_id,total,balance_amount,seats,status,has_insurance,utm,discount_total,coupon_id,stripe_checkout_session_id)
			values ($1,$2,100,80,2,'confirmed',true,'{"source":"google","medium":"organic"}',10,$3,'csXtestX1'),
				($4,$2,50,40,1,'confirmed',false,'{"source":"facebook"}',5,$3,'cs_test_1')`, [real, product, coupon, booking]);
		await db.query(`insert into public.payments(booking_id,kind,amount) values
			($1,'deposit',20), ($1,'refund',5), ($2,'deposit',10), ($2,'refund',10)`, [real, booking]);
		expect(await dashboard()).toBeNull();
		const marker = (await readFile(dashboardMigration, 'utf8')).split(';')[0];
		await db.exec(marker);
		expect((await db.query('select * from analytics.test_bookings')).rows).toEqual([{ booking_id: booking }]);
		await db.exec('set role service_role');
		expect(await dashboard()).toMatchObject({
			summary: {
				bookings_created: 1, bookings_sold: 1, seats_sold: 2, conversion_rate: 1, insurance_rate: 1,
				deposits_collected: 20, refunds: 5, gross_sales: 100, balance_to_collect: 80,
			},
			productRanking: [{ product_key: 'saona/first-class', bookings_sold: 1, seats_sold: 2, gross_sales: 100 }],
			sources: [{ source: 'google', medium: 'organic', gross_sales: 100 }],
			couponUsage: [],
			dailySeries: expect.arrayContaining([expect.objectContaining({ seats_departing: 2 })]),
		});
		expect(await dashboard(true)).toMatchObject({ couponUsage: [{ code: 'OFERTA', gross_sales: 100, discount_total: 10, bookings_sold: 1 }] });
	});
});

describe('Informes de Search Console', () => {
	it('protege lecturas, importaciones y la última sincronización válida', async () => {
		const save = (to: string) => db.query('select public.analytics_save_search($1)', [
			JSON.stringify(Object.fromEntries([7, 30, 90, 365].map(days => [days, { to, dates: [], pages: [], queries: [] }]))),
		]);
		for (const role of ['anon', 'authenticated']) {
			await db.exec('set role ' + role);
			await expect(save('2026-12-29')).rejects.toThrow('permission denied');
			await expect(db.query('select public.analytics_search(30)')).rejects.toThrow('permission denied');
		}
		await db.exec('set role service_role');
		await save('2026-12-27');
		await save('2026-12-26');
		await expect(db.query("select public.analytics_save_search('{}'::jsonb)")).rejects.toThrow('invalid_search_report');
		const rows = await db.query("select public.analytics_search(30)->>'to' as latest");
		expect(rows.rows).toEqual([{ latest: '2026-12-27' }]);
	});
});
