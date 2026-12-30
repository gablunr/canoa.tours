import { describe, expect, it } from 'vitest';
import { childBands, type TripRate } from '../destination/trip-comparison';
import { compareIslands, saonaChoices } from './island-prices';

const rates: TripRate[] = [
	{
		name: 'Saona', slug: 'catamaran', pricePer: 'person', price: 55, deposit: 15,
		childPrice: { fromAge: 3, toAge: 11, amount: 35 }, pickupFees: { bavaro: 15, macao: 20, 'uvero-alto': 25 },
		days: ['tuesday'], maxPassengers: null, allowOwnTransport: true,
	},
	{
		name: 'Catalina', slug: 'snorkel', pricePer: 'person', price: 65, deposit: 30,
		childPrice: { fromAge: 4, toAge: 11, amount: 45 }, pickupFees: { bavaro: 10, macao: 25, 'uvero-alto': 25, bayahibe: 20 },
		days: ['tuesday'], maxPassengers: null, allowOwnTransport: true,
	},
];

describe('Comparador de islas', () => {
	it.each([
		['bavaro', 'US$190', 'US$205', 'US$15'],
		['macao', 'US$205', 'US$250', 'US$45'],
		['uvero-alto', 'US$220', 'US$250', 'US$30'],
	])('coincide con la cotización de dos adultos y un niño de 8 años desde %s', (zone, saona, catalina, delta) => {
		const result = compareIslands(rates, zone, 2, [8]);
		expect(result.rows.find(row => row.field === 'total')?.values).toEqual([saona, catalina]);
		expect(result.rows.find(row => row.field === 'deposit')?.values).toEqual(['US$45', 'US$90']);
		expect(result.totals).toEqual([saona, catalina]);
		expect(result.deposits).toEqual(['US$45', 'US$90']);
		expect(result.note).toContain(`Catalina cuesta ${delta} más`);
	});

	it('separa saldos, anticipo y traslados sin cobrar dos veces', () => {
		const result = compareIslands(rates, 'bavaro', 2, [8]);
		expect(result.rows.map(row => row.values)).toEqual([
			['US$145', 'US$175'], ['US$45', 'US$30'], ['US$190', 'US$205'], ['US$45', 'US$90'], ['US$145', 'US$115'],
		]);
		const port = compareIslands(rates, 'port', 2, [8]);
		expect(port.rows.filter(row => !row.hidden).map(row => row.values)).toEqual([
			['US$145', 'US$175'], ['US$45', 'US$90'], ['US$100', 'US$85'],
		]);
	});

	it('un niño de 3 años requiere confirmar el precio de Catalina', () => {
		expect(childBands(rates, 3)).toEqual([{ from: 3, to: 3 }, { from: 4, to: 11 }]);
		const result = compareIslands(rates, 'bavaro', 2, [3, 11]);
		expect(result.totals).toEqual(['US$240', 'Consultar']);
		expect(result.deposits).toEqual(['US$60', undefined]);
		expect(result.note).toContain('Catalina empieza a los 4 años');
		expect(result.rows.find(row => row.field === 'total')?.values).toEqual(['US$240', '—']);
	});

	it('distingue recogida no disponible y no inventa una diferencia', () => {
		const result = compareIslands(rates, 'bayahibe', 2, []);
		expect(result.note).toContain('No hay recogida para Saona');
		expect(result.announcement).not.toContain('más');
		expect(result.rows.find(row => row.field === 'total')?.values).toEqual(['—', 'US$170']);
	});

	it('respeta la capacidad y la edad mínima configuradas', () => {
		const result = compareIslands([{ ...rates[0], maxPassengers: 2 }, { ...rates[1], minAge: 7 }], 'bavaro', 2, [6]);
		expect(result.note).toContain('Máximo 2 personas');
		expect(result.note).toContain('Desde 7 años');
		expect(result.rows.every(row => row.values.every(value => value === '—'))).toBe(true);
	});
});

describe('Modalidades de Saona', () => {
	const vip = { ...rates[0], slug: 'vip-4-playas', price: 79, deposit: 20, childPrice: { fromAge: 3, toAge: 10, amount: 59 } };
	const first = { ...vip, slug: 'first-class', price: 99, deposit: 25, childPrice: { ...vip.childPrice, amount: 69 } };
	const catalog = [rates[0], first, vip, { ...vip, slug: 'privada' }].map(rate => ({ productKey: 'isla-saona/' + rate.slug, rate }));

	it('prioriza la VIP, omite la privada y ofrece solo las excursiones publicadas', () => {
		expect(saonaChoices(catalog).map(choice => choice.activity)).toEqual(['VIP 4 Playas', 'First Class', 'Catamarán']);
		expect(saonaChoices(catalog.slice(0, 2))[0].activity).toBe('First Class');
		expect(saonaChoices(catalog.slice(-1))).toEqual([]);
	});

	it('conserva los tramos al cambiar de modalidad, incluso sin traslado', () => {
		const options = saonaChoices(catalog).map(({ tour }) => tour.rate);
		expect(childBands([...options, rates[1]], 3)).toEqual([{ from: 3, to: 3 }, { from: 4, to: 10 }, { from: 11, to: 11 }]);
		const quotes = options.map(rate => compareIslands([rate, rates[1]], 'port', 2, [10, 11]));
		expect(quotes.map(q => q.totals)).toEqual([['US$296', 'US$220'], ['US$366', 'US$220'], ['US$180', 'US$220']]);
		expect(quotes.map(q => q.deposits[0])).toEqual(['US$80', 'US$100', 'US$60']);
		expect(quotes[0].childNote).toContain('En Saona se paga la tarifa de adulto desde los 11 años');
		expect(quotes[2].childNote).toBe('Desde los 12 años se paga la tarifa de adulto.');
	});

	it('actualiza recogida y disponibilidad sin alterar el precio del snorkel', () => {
		const selected = { ...first, pickupFees: { bayahibe: 12 } };
		expect(compareIslands([vip, rates[1]], 'bayahibe', 2, []).totals).toEqual(['Consultar', 'US$170']);
		expect(compareIslands([selected, rates[1]], 'bayahibe', 2, []).totals).toEqual(['US$222', 'US$170']);
	});
});
