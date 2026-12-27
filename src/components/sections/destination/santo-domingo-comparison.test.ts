import { describe, expect, it } from 'vitest';
import { compareSanto, santoDepartures, type SantoRate } from './santo-domingo-comparison';

const classic: SantoRate = {
	slug: 'clasica',
	name: 'Clásica',
	price: 69,
	deposit: 20,
	pickupFees: { bavaro: 0, macao: 10, capcana: 15 },
	days: [2, 4, 6],
	maxPassengers: null,
};
const vip: SantoRate = { ...classic, slug: 'vip', name: 'VIP', price: 95, deposit: 25, maxPassengers: 15, days: [3, 6] };
const rates = [classic, vip];

describe('Comparador de Santo Domingo', () => {
	it.each([
		['bavaro', 138, 190],
		['macao', 158, 210],
		['capcana', 168, 220],
	] as const)('suma el traslado de dos adultos desde %s sin añadir otra vez el anticipo', (zone, base, extra) => {
		const { offers, difference, schedule } = compareSanto(rates, zone, 2, 'all');
		expect(offers[0].amounts).toMatchObject({ total: `US$${base}`, deposit: 'US$40', balance: `US$${base - 40}` });
		expect(offers[1].amounts).toMatchObject({ total: `US$${extra}`, deposit: 'US$50', balance: `US$${extra - 50}` });
		expect(schedule).toContain('los sábados');
		expect(difference).toContain('US$52 más');
	});

	it('solo muestra días con salida y distingue el sábado de los días exclusivos', () => {
		expect(santoDepartures(rates).map(({ name }) => name)).toEqual(['Martes', 'Miércoles', 'Jueves', 'Sábado']);
		expect(compareSanto(rates, 'bavaro', 1, '2').schedule).toBe('Solo sale la Clásica.');
		expect(compareSanto(rates, 'bavaro', 1, '3').schedule).toBe('Solo sale la VIP.');
		expect(compareSanto(rates, 'bavaro', 1, '4').difference).toBe('');
		expect(compareSanto([vip, classic], 'bavaro', 1, '6').difference).toContain('US$26 más');
		expect(compareSanto(rates, 'bavaro', 1, '2').offers[1].scheduled).toBe(false);
	});

	it('distingue la recogida incluida de una tarifa inexistente y calcula la diferencia según la zona', () => {
		expect(compareSanto(rates, 'bavaro', 1, 'all').offers[0].amounts?.pickup).toBe('Incluido');
		expect(compareSanto(rates, 'port', 1, 'all').offers[0].amounts).toBeNull();
		expect(compareSanto([classic, { ...vip, pickupFees: { bavaro: 4.5 } }], 'bavaro', 2, 'all').difference).toContain('US$61');
	});

	it('aplica la tarifa de adulto a cada niño en las dos modalidades', () => {
		const { offers, label, difference } = compareSanto(rates, 'capcana', 2, '6', 1);
		expect(offers[0].amounts).toMatchObject({ adults: 'US$138', children: 'US$69', subtotal: 'US$207', pickup: 'US$45', total: 'US$252', share: '', deposit: 'US$60', balance: 'US$192' });
		expect(offers[1].amounts).toMatchObject({ adults: 'US$190', children: 'US$95', total: 'US$330', share: '', deposit: 'US$75', balance: 'US$255' });
		expect(label).toContain('2 adultos y 1 niño');
		expect(difference).toContain('US$78 más');
		expect(compareSanto(rates, 'bavaro', 14, 'all', 2).offers[1].amounts).toBeNull();
		expect(compareSanto(rates, 'bavaro', 2, 'all', 21).offers[0].amounts).toBeNull();
	});

	it('aplica el límite de cada excursión y admite grupos de más de seis', () => {
		const large = compareSanto(rates, 'bavaro', 16, 'all');
		expect(large.offers[0].amounts?.total).toBe('US$1104');
		expect(large.offers[1].amounts).toBeNull();
		expect(large.difference).toBe('');
		expect(compareSanto(rates, 'bavaro', 30, 'all', 1).offers[0].amounts?.total).toBe('US$2139');
		expect(compareSanto(rates, 'bavaro', 15, 'all').offers[1].amounts?.total).toBe('US$1425');
		expect(compareSanto(rates, 'bavaro', 0, 'all').offers[0].amounts).toBeNull();
	});
});
