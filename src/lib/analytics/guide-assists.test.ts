import { describe, expect, it } from 'vitest';
import { guideAssists } from './guide-assists';
import type { Observation, Sale, ReportOptions } from './aggregate';

const now = Date.parse('2026-03-05T15:00:00Z');
const iso = (n: number) => new Date(now - 60000 + n * 1000).toISOString();
const article = '/guias/viaje';
const next = '/samana/itinerario';
const tour = '/isla-saona/first-class';
const options: ReportOptions = {
	now, params: new URLSearchParams(), guides: new Map([[article, 'Viaje'], [next, 'Samaná']]), tours: new Map([[tour, 'First Class']]),
	summary: null, status: 'ok', diagnostics: { rejected: 0, failures: 0 },
};
const view = (path: string, n: number): Observation => ({
	at: iso(n), path, session: 'one', name: 'page_view', device: 'mobile', channel: 'search',
});
const sale: Sale = {
	session: 'one', tour, status: 'confirmed', currency: 'USD', total: 99, balance: 74, created: iso(10), confirmed: iso(11),
};
const report = (events: Observation[], sales: Sale[] = []) => guideAssists({
	events, sales, health: { first: null, last: null, aggregated: null, bytes: 0 },
}, options);

describe('Guías consultadas tras entrar en otra página', () => {
	it('evita volver a atribuir entradas directas, visitas de otros periodos o eventos futuros', () => {
		expect(report([view(article, 0), view(next, 1), view(tour, 2)], [sale])).toEqual([]);
		expect(report([view('/', -864000), view(next, 1)])).toEqual([]);
		expect(report([view('/', 0), view(article, 70)])).toEqual([]);
	});

	it('cuenta la primera guía y una única conversión por sesión', () => {
		const rows = report([view('/', 0), view(article, 1), view(next, 2), view(tour, 3), view(tour, 4)], [sale, sale]);
		expect(rows).toEqual([{ path: article, label: 'Viaje', sessions: 1, viewed: 1, converted: 1 }]);
	});

	it('excluye fichas anteriores y reservas pendientes, previas o no relacionadas', () => {
		expect(report([view(tour, 0), view(article, 1)], [sale])[0]).toMatchObject({ viewed: 0, converted: 0 });
		const rows = report([view('/', 0), view(article, 1), view(tour, 3)], [
			{ ...sale, created: iso(2) }, { ...sale, status: 'pending_payment' }, { ...sale, tour: '/samana/otra' }, { ...sale, session: 'two' },
		]);
		expect(rows[0]).toMatchObject({ viewed: 1, converted: 0 });
	});
});
