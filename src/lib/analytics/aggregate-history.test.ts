import { describe, expect, it } from 'vitest';
import { aggregateHistory, type History } from './aggregate-history';
import { periodFor, type ReportOptions } from './aggregate';
import { sourceName } from './sources';

const now = Date.parse('2026-03-01T04:02:00Z');
const path = '/isla-saona/first-class';
const options: ReportOptions = {
	now, params: new URLSearchParams(), guides: new Map([['/guias/viaje', 'Viaje']]), tours: new Map([[path, 'First Class']]),
	summary: { bookings_sold: 3, gross_sales: 200, deposits_collected: 51, balance_to_collect: 149, refunds: 5 },
	status: 'ok', diagnostics: { rejected: 0, failures: 0 },
};
const dims = {
	day: '2026-01-02', channel: 'search', source: 'www.google.com.do', entry: '/guias/viaje',
	campaign: 'saona', device: 'mobile', country: 'ES', tour: null,
} as const;
const visits = {
	...dims, kind: 'session', sessions: 8, viewed: 7, views: 12, selected: 5, dates: 5, details: 4, completed: 3,
	payment: 3, ready: 2, converted: 1, finished: 1, whatsapp: 2, comparisons: 2, errors: { pickup: 2 },
} as const;
const revenue = { ...dims, kind: 'sale', currency: 'USD', bookings: 1, total: 99, paid: 25, balance: 74, refunded: 0, pending: 1, tour: path } as const;
const data: History = {
	health: { first: '2026-01-02T18:00:00Z', last: null, aggregated: null, bytes: 0 },
	testSummary: { bookings_sold: 1, gross_sales: 2, deposits_collected: 1, balance_to_collect: 1, refunds: 5 },
	rows: [
		visits, { ...visits, device: 'desktop', country: 'US', sessions: 1, viewed: 0, views: 1, finished: 0, converted: 0 },
		{ ...visits, kind: 'tour', tour: path, sessions: 6, viewed: 6 },
		{ ...visits, kind: 'destination', tour: '/isla-saona', sessions: 7 },
		revenue, { ...revenue, channel: null, country: null, source: null, entry: null, campaign: null, device: null },
	],
};
const result = (query = '') => aggregateHistory(data, { ...options, params: new URLSearchParams('range=90&' + query) });

describe('Histórico y filtros del panel', () => {
	it('valida fechas, duración y las ventanas de las mediciones de rendimiento', () => {
		const period = (q: string) => periodFor(new URLSearchParams(q), now);
		expect(period('range=365').days).toBe(365);
		expect(period('range=90&tab=performance').days).toBe(30);
		expect(period('from=2026-01-01&to=2026-01-15')).toMatchObject({ custom: true, days: 15 });
		for (const params of ['from=2025-01-01&to=2026-03-01', 'from=2026-02-29&to=2026-03-01', 'from=2026-02-02&to=2026-02-01', 'from=2026-01-02&to=2026-03-02']) {
			expect(period(params)).toMatchObject({ custom: false, days: 7 });
		}
	});

	it('separa ventas y sesiones, descuenta pruebas y evita sumar las filas por destino y producto', () => {
		const report = result();
		expect(report).toMatchObject({ sessions: 9, views: 13, viewedTours: 7, converted: 1 });
		expect(report.sales).toMatchObject({ bookings: 2, total: 198, attributedTotal: 99, linked: 1, reconciled: true });
		expect(report.daily[0]).toMatchObject({ date: '2026-01-02', sessions: 9, views: 13 });
		expect(report.funnel.map((row) => row.value)).toEqual([6, 5, 4, 3, 3, 2, 1]);
		expect(report.sources).toEqual([
			{ label: 'Google orgánico', sessions: 9, bookings: 1, total: 99 },
			{ label: 'Sin atribución', sessions: 0, bookings: 1, total: 99 },
		]);
		expect(report.promotions[0]).toMatchObject({ label: 'saona', total: 99 });
		expect(report.landings[0]).toMatchObject({ label: '/guias/viaje', bookings: 1 });
	});

	it('aplica el segmento también a reservas, incidencias y ventas sin alterar la conciliación global', () => {
		const selected = result('channel=search&device=mobile&country=ES&scope=' + path);
		expect(selected).toMatchObject({ sessions: 6, errors: [{ label: 'Recogida', value: 2 }], pending: 1 });
		expect(selected.sales).toMatchObject({ bookings: 1, total: 99, paid: 25, reconciled: true });
		expect(result('scope=/isla-saona').sessions).toBe(7);
		expect(result('channel=paid').sessions).toBe(0);
		expect(result('from=2026-02-01&to=2026-02-24').sessions).toBe(0);
	});

	it('atribuye reservas y anticipos a la guía sin duplicar destinos o sumar reservas no vinculadas', () => {
		expect(result().guideEntries).toMatchObject([
			{ label: 'Viaje', sessions: 9, viewed: 7, converted: 1, bookings: 1, total: 99, paid: 25, refunded: 0 },
		]);
		expect(result('scope=' + path).guideEntries[0]).toMatchObject({ sessions: 6, payment: 3 });
		expect(result('country=US').guideEntries[0]).toMatchObject({ sessions: 0, bookings: 0, paid: 0 });
		expect(result('device=desktop').guideEntries[0]).toMatchObject({ sessions: 1, bookings: 0, paid: 0 });
	});

	it('mantiene cobros y reembolsos separados y evita mezclar divisas', () => {
		const payment = { ...revenue, bookings: 0, total: 0, paid: 2.15, refunded: 1.45 };
		const mixed = (currency: string) => aggregateHistory({ ...data, rows: [...data.rows, { ...payment, currency }] },
			{ ...options, params: new URLSearchParams('range=90') });
		expect(mixed('USD').guideEntries[0]).toMatchObject({ bookings: 1, paid: 27.15, refunded: 1.45 });
		expect(mixed('EUR').sales).toBeNull();
		expect(mixed('EUR').guideEntries[0]).toMatchObject({ bookings: 1, paid: 0, total: 0 });
	});

	it('no da acceso a un país con menos de tres sesiones por URL directa', () => {
		expect(result().countryOptions).toEqual([{ name: 'España', code: 'ES' }]);
		expect(result('country=US').sessions).toBe(0);
	});

	it('distingue Google orgánico de las campañas de pago y otros dominios', () => {
		expect(sourceName('google', 'paid')).toBe('Google de pago');
		expect(sourceName('google.es', 'search')).toBe('Google orgánico');
		expect(sourceName('google.es.example.net', 'referral')).toBe('google.es.example.net');
	});
});
