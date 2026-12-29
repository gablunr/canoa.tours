import { describe, expect, it } from 'vitest';
import { aggregate, periodFor, type Dataset, type Observation, type Sale } from './aggregate';

const now = Date.parse('2026-03-01T04:02:00.000Z');
const at = new Date(now - 1000).toISOString();
const path = '/isla-saona/first-class';
const options = {
	now, params: new URLSearchParams(), tours: new Map([[path, 'First Class']]),
	summary: null, status: 'ok' as const, diagnostics: { rejected: 0, failures: 0 },
};
const event: Observation = { at, path, session: 'a', channel: 'search', name: 'page_view', device: 'mobile' };
const sale: Sale = { session: 'a', tour: path, created: at, confirmed: at, status: 'confirmed', currency: 'USD', total: 99, balance: 59 };
const data: Dataset = { health: { first: at, last: at, aggregated: null, bytes: 0 }, events: [event], sales: [] };

describe('Informes por fecha de Santo Domingo', () => {
	it('usa medianoche local y limita la serie a la cobertura real', () => {
		expect(periodFor(new URLSearchParams('range=30'), now)).toMatchObject({ days: 30, from: '2026-01-31', to: '2026-03-01' });
		expect(periodFor(new URLSearchParams('range=180'), now - 121000)).toMatchObject({ days: 7, from: '2026-02-22', to: '2026-02-28' });
		expect(aggregate(data, options).daily).toEqual([{ date: '2026-03-01', views: 1, sessions: 1 }]);
	});

	it('cuenta las vistas de una sesión anterior sin duplicar la entrada ni trasladar el embudo al periodo actual', () => {
		const events = [{ ...event, path: '/', at: '2026-02-23T03:59:00Z' }, { ...event, at: '2026-02-23T04:01:00Z' }];
		const result = aggregate({ ...data, events, sales: [sale] }, options);
		expect(result).toMatchObject({ views: 1, sessions: 0, converted: 0, active: 0 });
		expect(result.funnel[0].value).toBe(0);
		expect(result.sales?.bookings).toBe(1);
	});

	it('distingue la primera campaña posterior y mantiene el origen de la sesión', () => {
		const events = [
			{ ...event, path: '/', at: new Date(now - 180000).toISOString() },
			{ ...event, campaign: 'islas', channel: 'campaign' as const },
			{ ...event, campaign: 'islas' },
			{ ...event, path: '/otra', at: new Date(now + 60000).toISOString() },
		];
		const report = aggregate({ ...data, events }, options);
		expect(report.entries).toEqual([{ label: '/', value: 1 }]);
		expect(report.campaigns).toEqual([]);
		expect(report.laterCampaigns).toEqual([{ label: 'islas', value: 1 }]);
		expect(report.activePages).toEqual([{ label: path, value: 1 }]);
		expect(report.channels[0].label).toBe('Buscadores');
	});

	it('conserva la fuente de las ventas cuando la página de entrada se vio antes del periodo', () => {
		const attributed = { ...sale, channel: 'search' as const, source: 'google.es', campaign: 'islas', entry: '/guias/llegar' };
		const report = aggregate({ ...data, events: [], sales: [attributed] }, options);
		expect(report.landings[0]).toMatchObject({ label: '/guias/llegar', sessions: 0, bookings: 1 });
		expect(report.sources[0]).toMatchObject({ label: 'Google orgánico', total: 99 });
		expect(report.promotions[0]).toMatchObject({ label: 'islas', total: 99 });
	});

	it('separa ventas, saltos y conversiones sin duplicar al comprar dos veces', () => {
		const result = aggregate({ ...data, events: [event, event, { ...event, name: 'details_step' }], sales: [sale, sale] }, options);
		expect(result.sales).toMatchObject({ linked: 2, total: 198 });
		expect(result).toMatchObject({ converted: 1, directEntries: 1, skippedSteps: 1 });
		expect(result.funnel.map((row) => row.value)).toEqual([1, 0, 0, 0, 0, 0, 0]);
	});

	it('evita sumar divisas y conserva las devoluciones aunque se cancele la reserva', () => {
		const sales = [sale, { ...sale, currency: 'EUR', status: 'cancelled' }, { ...sale, confirmed: null, status: 'pending_payment' }];
		const result = aggregate({ ...data, sales, payments: [{ currency: 'EUR', paid: 0, refunded: 40 }] }, options);
		expect(result.pending).toBe(1);
		expect(result.sales).toBeNull();
		expect(result.salesByCurrency).toMatchObject([{ currency: 'EUR', total: 0, refunded: 40 }, { currency: 'USD', total: 99, refunded: 0 }]);
	});

	it('separa la creación de la reserva de la fecha en que se cobra', () => {
		const old = { ...sale, created: '2026-02-20T10:00:00Z' };
		const payments = [{ currency: 'USD', paid: 40, refunded: 5 }];
		const summary = { bookings_sold: 0, gross_sales: 0, deposits_collected: 40, balance_to_collect: 0, refunds: 5 };
		const result = aggregate({ ...data, sales: [old], payments }, { ...options, summary });
		expect(result.sales).toMatchObject({ bookings: 0, total: 0, paid: 40, refunded: 5, balance: 0, reconciled: true });
	});

	it('advierte sobre diferencias de importes y de cantidad de ventas', () => {
		const summary = { bookings_sold: 1, gross_sales: 100, deposits_collected: 40, balance_to_collect: 59, refunds: 0 };
		for (const reference of [summary, { ...summary, bookings_sold: 2, gross_sales: 99 }]) {
			expect(aggregate({ ...data, sales: [sale] }, { ...options, summary: reference }).sales?.reconciled).toBe(false);
		}
	});

	it('combina muestras de páginas sin promediar percentiles y distingue un cero de una muestra ausente', () => {
		const series: Dataset = { ...data, events: [], vitalGroups: [
			{ path, device: 'mobile', metric: 'LCP', samples: [0, 1, 2, 3], last: at },
			{ path: '/', device: 'mobile', metric: 'LCP', samples: [1000], last: at },
			{ path, device: 'desktop', metric: 'INP', samples: [0], last: at },
		] };
		const report = aggregate(series, { ...options, params: new URLSearchParams('device=mobile') });
		expect(report.vitals).toHaveLength(1);
		expect(report.vitals[0].samples.slice(0, 2)).toEqual([{ name: 'LCP', value: 3, count: 5 }, { name: 'INP', value: null, count: 0 }]);
		const single = aggregate(series, { ...options, params: new URLSearchParams({ path }) });
		expect(single.vitals[0].samples[0].value).toBe(2);
		expect(single.vitals[1].samples[1]).toMatchObject({ count: 1, value: 0 });
		expect(single.lastVital).toBe(at);
	});
});
