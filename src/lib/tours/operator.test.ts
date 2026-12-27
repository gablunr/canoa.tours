import { describe, expect, it } from 'vitest';
import { quoteBooking } from '../booking/pricing';

describe('Tarifas por vehículo', () => {
	it('cobra un único traslado y anticipo por lancha sin cobrar el aviso de bebé', () => {
		expect(quoteBooking({
			pricingMode: 'per_group', adultPrice: 80, childPrice: null,
			adults: 2, infants: 1, children: 0, depositType: 'fixed', depositValue: 30,
			pickupFeePerPerson: 10, pickupPerGroup: true,
			insurance: false, insurancePricePerPerson: 4.99, coupon: null,
		})).toMatchObject({ total: 90, pickupTotal: 10, depositAmount: 30, balanceAmount: 60 });
	});
});
