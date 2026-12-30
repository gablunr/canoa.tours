import { describe, expect, it } from 'vitest';
import { sharedFamilyFare } from './family-fare';

describe('Tarifa familiar sin descuento infantil', () => {
	it.each(['fiesta/party-boat', 'isla-saona/vip-4-playas', 'isla-saona/first-class'])('respeta la tarifa de catálogo de %s', (productKey) => {
		const tour = { productKey, pricePer: 'person' as const };
		expect(sharedFamilyFare(tour)).toBe(true);
		expect(sharedFamilyFare({ ...tour, childPrice: { fromAge: 3, toAge: 10, amount: 59 } })).toBe(false);
		expect(sharedFamilyFare({ ...tour, minAge: 18 })).toBe(false);
		expect(sharedFamilyFare({ ...tour, pricePer: 'group' })).toBe(false);
	});

	it('no da por supuesto que un producto sin tarifa infantil admita menores', () => {
		expect(sharedFamilyFare({ productKey: 'fiesta/imagine-cave', pricePer: 'person' })).toBe(false);
	});
});
