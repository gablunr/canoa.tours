import { describe, expect, it } from 'vitest';
import { quoteBooking } from '../../lib/booking/pricing';
import { catalogPrice, type CatalogRate } from './catalog-pricing';

const cabin: CatalogRate = {
	price: 450, pricePer: 'group', priceUnit: 'por grupo de hasta 6 personas', pickupFees: { bavaro: 15 },
};
const seat: CatalogRate = {
	price: 40, pricePer: 'person', priceUnit: 'por plaza en vuelo doble', pickupFees: { bavaro: 0, capcana: 15 },
};

describe('Precio visible en el catálogo', () => {
	it('no considera gratuito un traslado sin zona o sin tarifa conocida', () => {
		expect(catalogPrice(cabin, '', 2)).toMatchObject({ amount: 450, unit: cabin.priceUnit, pickup: 'Depende del hotel' });
		expect(catalogPrice(cabin, 'unknown', 2).amount).toBeNull();
	});
	it('suma el traslado de cada pasajero una sola vez en la lancha privada', () => {
		expect(catalogPrice(cabin, 'bavaro', 2)).toMatchObject({ amount: 480, unit: 'por grupo de 2 personas' });
		expect(catalogPrice(cabin, 'bavaro', 6).amount).toBe(540);
	});
	it('mantiene la unidad de precio al incluir el traslado por persona', () => {
		expect(catalogPrice(seat, 'bavaro', 2)).toMatchObject({ amount: 40, pickup: 'Sin cargo' });
		expect(catalogPrice(seat, 'capcana', 6)).toMatchObject({ amount: 55, unit: seat.priceUnit });
	});
	it('cobra una vez el traslado por lancha sin aplicar el tamaño del grupo de Saona', () => {
		const boat: CatalogRate = { ...cabin, price: 80, priceUnit: 'por lancha doble', pickupFees: { bavaro: 10 } };
		expect(catalogPrice(boat, 'bavaro', 6, true)).toMatchObject({ amount: 90, unit: boat.priceUnit });
		expect(catalogPrice(boat, 'fuera', 2, true)).toMatchObject({ amount: null, pickup: 'Zona no disponible' });
	});
	it.each([0, 15, 25])('mantiene la cuota de menores y traslado de %i por persona en el catálogo y la reserva', (fee) => {
		const rate: CatalogRate = {
			...seat, price: 99, priceUnit: 'por adulto', pickupFees: { hotel: fee },
			childPrice: { fromAge: 3, toAge: 10, amount: 69 },
		};
		const catalog = catalogPrice(rate, 'hotel', 2);
		const booking = quoteBooking({
			pricingMode: 'per_person', adultPrice: rate.price, childPrice: 69, adults: 2, children: 1, infants: 1,
			depositType: 'fixed', depositValue: 25, pickupFeePerPerson: fee, insurance: false, insurancePricePerPerson: 0, coupon: null,
		});
		expect(catalog.amount! * 2 + catalog.child!).toBe(booking.total);
		expect(catalogPrice(rate, 'fuera', 2).child).toBeUndefined();
	});
});
