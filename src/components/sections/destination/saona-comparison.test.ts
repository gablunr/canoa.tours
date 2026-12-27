import { describe, expect, it } from 'vitest';
import { adultCounts, compareSaona, groupLabel, priceBreakdown, saonaQuote, type SaonaRate } from './saona-comparison';

const standard: SaonaRate = {
	slug: 'catamaran',
	price: 55,
	pricePer: 'person',
	deposit: 15,
	pickupFees: { bavaro: 15, macao: 20, capcana: 25 },
	maxGroupSize: null,
};
const vip: SaonaRate = { ...standard, slug: 'vip-4-playas', price: 79 };
const privateBoat: SaonaRate = { ...standard, slug: 'privada', price: 450, pricePer: 'group', deposit: 100, maxGroupSize: 6 };

describe('Saona comparison', () => {
	it.each([
		['port', 0, 110],
		['bavaro', 30, 140],
		['macao', 40, 150],
		['capcana', 50, 160],
	] as const)('quotes two adults from %s with the deposit included in the total', (zone, pickupTotal, total) => {
		expect(saonaQuote(standard, zone, 2)).toMatchObject({
			subtotal: 110,
			pickupTotal,
			total,
			depositAmount: 30,
			balanceAmount: total - 30,
			pickupPending: false,
		});
	});

	it.each(adultCounts)('prices the private boat once and transfers per passenger for %i adults', (adults) => {
		expect(saonaQuote(privateBoat, 'bavaro', adults)).toMatchObject({
			subtotal: 450,
			total: 450 + 15 * adults,
			depositAmount: 100,
		});
	});

	it('honors capacity limits and treats unknown zones differently from free transfers', () => {
		expect(saonaQuote({ ...privateBoat, maxGroupSize: 4 }, 'port', 5)).toBeNull();
		expect(saonaQuote(standard, 'unlisted', 1)).toBeNull();
		expect(saonaQuote({ ...standard, pickupFees: { bavaro: 0 } }, 'bavaro', 1)?.total).toBe(55);
		expect(saonaQuote(standard, 'port', 0)).toBeNull();
		expect(saonaQuote(standard, 'port', 7)).toBeNull();
	});

	it('compares the two totals regardless of row order or transfer price', () => {
		expect(compareSaona([vip, privateBoat, standard], 'bavaro', 2).difference).toContain('US$48 más');
		expect(compareSaona([standard, { ...vip, pickupFees: { bavaro: 5.25 } }], 'bavaro', 3).difference).toContain('US$42,75 más');
		expect(compareSaona([standard, { ...vip, price: 40 }], 'port', 1).difference).toContain('US$15 menos');
		expect(compareSaona([standard], 'port', 2).difference).toBe('');
		expect(compareSaona([standard, { ...vip, pickupFees: {} }], 'bavaro', 2).difference).toBe('');
	});
});

describe('totales del comparador', () => {
	it('muestra el coste por adulto sin repetir el precio de una sola persona', () => {
		expect(priceBreakdown(saonaQuote(standard, 'bavaro', 2)!, 2)).toMatchObject({ total: 'US$140', share: 'US$70 por adulto' });
		expect(priceBreakdown(saonaQuote(standard, 'port', 1)!, 1).share).toBe('');
		expect(groupLabel(1, 'port')).toBe('Total para 1 adulto sin traslado');
		expect(groupLabel(6, 'bavaro')).toBe('Total para 6 adultos con traslado');
	});

	it('indica cuándo se redondea el reparto del precio del barco', () => {
		const quote = saonaQuote({ ...privateBoat, price: 451 }, 'port', 3)!;
		expect(priceBreakdown(quote, 3)).toMatchObject({ total: 'US$451', share: '≈ US$150,33 por adulto' });
	});
});
