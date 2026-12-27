import { describe, expect, it } from 'vitest';
import { quoteBooking, type QuoteInput } from './pricing';
import { summaryRows, totalLabel } from './summary';

const snorkel: QuoteInput = {
	pricingMode: 'per_person',
	adultPrice: 65,
	childPrice: 45,
	adults: 2,
	children: 0,
	infants: 1,
	depositType: 'fixed',
	depositValue: 15,
	pickupFeePerPerson: null,
	insurance: false,
	insurancePricePerPerson: 4.99,
	coupon: null,
};
const context = { hasPickup: true, commonFare: false, couponCode: null };

describe('booking price breakdown', () => {
	it('keeps the initial amount a subtotal until a hotel zone is known', () => {
		const quote = quoteBooking(snorkel);
		expect(totalLabel(quote)).toBe('Subtotal sin traslado');
		expect(summaryRows(quote, { ...context, hasPickup: false })).toEqual([
			{ label: 'Adultos × 2', amount: 'US$130' },
			{ label: 'Recogida', amount: 'Según la zona' },
		]);
		expect(summaryRows(quote, context)[1].amount).toBe('Zona por confirmar');
	});

	it.each([
		[65, 15, 160, 30],
		[120, 30, 270, 60],
		[99, 25, 228, 50],
		[119, 30, 268, 60],
	])('shows paid pickup once for two adults and a baby at $%i each', (adultPrice, depositValue, total, deposit) => {
		const quote = quoteBooking({ ...snorkel, adultPrice, depositValue, pickupFeePerPerson: 15 });
		expect(totalLabel(quote)).toBe('Total');
		expect(quote).toMatchObject({ total, depositAmount: deposit, balanceAmount: total - deposit });
		expect(summaryRows(quote, context).slice(1)).toEqual([{ label: 'Recogida × 2', amount: 'US$30' }]);
	});

	it('includes children and excludes infants from paid pickup', () => {
		const quote = quoteBooking({ ...snorkel, children: 1, pickupFeePerPerson: 15 });
		expect(quote).toMatchObject({ total: 220, depositAmount: 45, balanceAmount: 175 });
		expect(summaryRows(quote, context).at(-1)).toEqual({ label: 'Recogida × 3', amount: 'US$45' });
	});

	it('lists included pickup before insurance for a shared participant fare', () => {
		const quote = quoteBooking({ ...snorkel, childPrice: null, pickupFeePerPerson: 0, insurance: true });
		expect(totalLabel(quote)).toBe('Total');
		expect(summaryRows(quote, { ...context, commonFare: true })).toEqual([
			{ label: 'Participantes × 2', amount: 'US$130' },
			{ label: 'Recogida', amount: 'Sin cargo' },
			{ label: 'Seguro × 2', amount: 'US$9,98' },
		]);
	});
});
