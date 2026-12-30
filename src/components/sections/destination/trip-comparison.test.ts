import { describe, expect, it } from 'vitest';
import { childBands, compareTrips, type Selection, type TripRate } from './trip-comparison';

const two: Selection = { zone: 'bavaro', day: 'all', category: 'all', adults: 2, children: 0 };
function rate(slug: string, price: number, deposit: number, fee: number, options: Partial<TripRate> = {}): TripRate {
	return {
		slug, name: slug, price, deposit, pricePer: 'person', maxPassengers: null,
		pickupFees: { bavaro: fee }, days: ['thursday', 'saturday'], allowOwnTransport: fee > 0, ...options,
	};
}
const child = (amount: number, fromAge = 4, toAge = 11) => ({ amount, fromAge, toAge });
const double = { pricePer: 'group', maxPassengers: 2, minAge: 5 } as const;
const limon = rate('cayo-levantado-el-limon', 99, 39, 10, { childPrice: child(59), minAge: 4 });
const crossing = rate('3-maravillas', 119, 25, 0, {
	childPrice: child(85, 3, 10), seasonal: { adultPrice: 135, childPrice: 95 },
});
const snorkel = rate('snorkel', 65, 30, 10, { childPrice: child(45) });
const diving = rate('buceo', 120, 40, 10, { minAge: 11 });
const boat = rate('party-boat', 54, 24, 5, { pickupFees: { bavaro: 5, 'uvero-alto': 10 } });
const buggies = rate('buggies', 80, 35, 0, double);
const predator = rate('buggies-predator', 90, 40, 0, double);
const safari = rate('safari', 75, 25, 0, { childPrice: child(50), days: ['thursday'] });
const speed = rate('speed-boat', 80, 30, 10, { ...double, days: ['sunday'] });
const sea = rate('seaquarium', 125, 31.25, 0, { minAge: 5 });
const flight = rate('parasailing', 45, 30, 10, { minAge: 5 });
const disco = rate('imagine-cave', 40, 5, 15, { minAge: 18 });

describe('Tramos infantiles del comparador', () => {
	it.each([
		{ name: 'Samaná', rates: [limon, crossing], min: 3, expected: [[3, 3], [4, 10], [11, 11]] },
		{ name: 'Catalina', rates: [snorkel, diving], min: 4, expected: [[4, 10], [11, 11]] },
		{ name: 'Aventura', rates: [buggies, predator, safari, speed, sea, flight], min: 4, expected: [[4, 4], [5, 11]] },
		{ name: 'Fiesta', rates: [boat, disco], min: 3, expected: [[3, 11]] },
	])('mantiene precios y restricciones de $name al sustituir cada edad por el inicio del tramo', ({ rates, min, expected }) => {
		const bands = childBands(rates, min);
		expect(bands).toEqual(expected.map(([from, to]) => ({ from, to })));
		for (const { from, to } of bands) {
			const selection = { ...two, adults: 1, children: 1 };
			const base = compareTrips(rates, { ...selection, ages: [from] });
			for (let age = from; age <= to; age++) {
				expect(compareTrips(rates, { ...selection, ages: [age] })).toEqual(base);
			}
		}
	});

	it('omite límites de tarifa por debajo de la edad de acceso y detecta cambios de tarifa sin edad mínima', () => {
		expect(childBands([{ ...safari, minAge: 5 }], 3)).toEqual([{ from: 3, to: 4 }, { from: 5, to: 11 }]);
		expect(childBands([safari], 3)).toEqual([{ from: 3, to: 3 }, { from: 4, to: 11 }]);
		expect(childBands([disco], 12)).toEqual([]);
	});

	it('rechaza cantidades y edades incompatibles, incluso cuando la tarifa es única', () => {
		for (const ages of [[], [3], [3, 4, 5], [3, 2], [4, 12], [4, 5.5], [4, NaN]]) {
			expect(compareTrips([boat], { ...two, children: 2, ages }).offers[0].amounts).toBeNull();
		}
		expect(compareTrips([boat], { ...two, ages: [3] }).offers[0].amounts).toBeNull();
	});

	it('calcula el total de hermanos de 4, 10 y 11 años al seleccionar dos plazas de 4–10 y una de 11', () => {
		const family = { ...two, children: 3, ages: [4, 4, 11] };
		const results = compareTrips([limon, crossing], family);
		expect(results).toEqual(compareTrips([limon, crossing], { ...family, ages: [11, 10, 4] }));
		expect(results.offers[0].amounts).toMatchObject({ total: 'US$425', deposit: 'US$195', pickup: 'US$50' });
		expect(results.offers[1].amounts).toMatchObject({ total: 'US$527', deposit: 'US$125', children: 'US$170' });
		expect(compareTrips([crossing], { ...family, whales: true }).offers[0].amounts?.total).toBe('US$595');
		expect(compareTrips([limon], { ...family, ages: [11, 4, 3] }).offers[0].unavailable).toBe('Desde 4 años');
	});
});

describe('Comparación por zona y grupo', () => {
	it('incluye el traslado y desglosa anticipo y saldo desde Bávaro', () => {
		const { offers, difference } = compareTrips([limon, crossing], two);
		expect(offers[0].amounts).toMatchObject({ total: 'US$218', share: 'US$109 por adulto', pickup: 'US$20', deposit: 'US$78', balance: 'US$140' });
		expect(offers[1].amounts).toMatchObject({ total: 'US$238', deposit: 'US$50', balance: 'US$188' });
		expect(difference).toContain('US$20 más');
		expect(compareTrips([limon, crossing], { ...two, zone: 'port' }).offers.map(({ amounts }) => amounts?.total)).toEqual(['US$198', undefined]);
	});

	it('usa la tarifa infantil propia de cada oferta e incluye sus traslados', () => {
		const { offers, difference } = compareTrips([limon, crossing], { ...two, children: 1, ages: [6] });
		expect(offers[0].amounts).toMatchObject({ total: 'US$287', children: 'US$59', share: '', deposit: 'US$117' });
		expect(offers[1].amounts).toMatchObject({ total: 'US$323', children: 'US$85', deposit: 'US$75' });
		expect(difference).toContain('US$36 más');
	});

	it('distingue recogida incluida, salida sin traslado y zona sin tarifa', () => {
		expect(compareTrips([crossing], two).offers[0].amounts?.pickup).toBe('Incluido');
		expect(compareTrips([boat], { ...two, zone: 'uvero-alto' }).offers[0].amounts?.total).toBe('US$128');
		expect(compareTrips([crossing], { ...two, zone: 'port' }).offers[0].amounts).toBeNull();
		expect(compareTrips([limon], { ...two, zone: 'fuera' }).offers[0].amounts).toBeNull();
	});

	it('respeta la edad para bucear y diferencia las tarifas a los once años', () => {
		expect(compareTrips([snorkel, diving], two).offers.map(({ amounts }) => amounts?.total)).toEqual(['US$150', 'US$260']);
		const family = { ...two, children: 1 };
		const offers = (...ages: number[]) => compareTrips([snorkel, diving], { ...family, ages }).offers;
		expect(offers()[1].amounts).toBeNull();
		expect(offers(8)[0].amounts).toMatchObject({ total: 'US$205', deposit: 'US$90', balance: 'US$115' });
		expect(offers(8)[1].unavailable).toBe('Desde 11 años');
		expect(offers(11)[1].amounts).toMatchObject({ total: 'US$390', children: 'US$120' });
	});

	it('filtra tipo de aventura y día de salida a la vez', () => {
		const rates = [speed, predator, safari];
		const onSunday = compareTrips(rates, { ...two, day: 'sunday' });
		expect(onSunday.offers.map((offer) => offer.visible)).toEqual([true, false, false]);
		const onSaturday = compareTrips(rates, { ...two, day: 'saturday', category: 'buggies' });
		expect(onSaturday.offers.map((offer) => offer.visible)).toEqual([false, true, false]);
	});

	it('no promete una tarifa de pareja a grupos impares o de más de dos personas', () => {
		expect(compareTrips([buggies, predator], two).offers.map(({ amounts }) => amounts?.total)).toEqual(['US$80', 'US$90']);
		expect(compareTrips([buggies], { ...two, adults: 1 }).offers[0].amounts).toBeNull();
		expect(compareTrips([speed], { ...two, adults: 3 }).offers[0].amounts).toBeNull();
		expect(compareTrips([buggies], { ...two, adults: 1, children: 3, ages: [7, 7, 7] }).offers[0].amounts).toBeNull();
		expect(compareTrips([safari], { ...two, children: 1, ages: [4] }).offers[0].amounts?.total).toBe('US$200');
	});

	it('cobra una sola lancha y un traslado por vehículo cuando viaja un niño', () => {
		const family = { ...two, adults: 1, children: 1, ages: [6] };
		expect(compareTrips([speed], family).offers[0].amounts).toMatchObject({
			total: 'US$90', deposit: 'US$30', balance: 'US$60', pickup: 'US$10', adultLabel: 'Lancha doble', childLabel: '',
		});
		expect(compareTrips([speed], { ...family, zone: 'port' }).offers[0].amounts?.total).toBe('US$80');
		expect(compareTrips([speed], { ...family, zone: 'bayahibe' }).offers[0].unavailable).toBe('Zona no disponible');
		expect(compareTrips([speed], { ...two, adults: 4 }).offers[0].amounts).toBeNull();
	});
	it('calcula los grupos mixtos y el suplemento de ballenas en 3 Maravillas', () => {
		const family = { ...two, children: 2, ages: [3, 11] };
		expect(compareTrips([crossing], family).offers[0].amounts).toMatchObject({ total: 'US$442', children: 'US$85' });
		expect(compareTrips([crossing], { ...family, whales: true }).offers[0].amounts).toMatchObject({ total: 'US$500', children: 'US$95' });
		expect(compareTrips([crossing], { ...family, ages: [3, 0] }).offers[0].amounts).toBeNull();
	});
	it('restringe las discotecas a adultos y admite niños en Party Boat', () => {
		const family = { ...two, children: 1, ages: [3] };
		const prices = compareTrips([disco, boat], family).offers;
		expect(prices[0].unavailable).toBe('Desde 18 años');
		expect(prices[1].amounts).toMatchObject({ total: 'US$177', deposit: 'US$72', children: 'US$54', pickup: 'US$15' });
		expect(compareTrips([boat], { ...family, zone: 'uvero-alto' }).offers[0].amounts?.total).toBe('US$192');
	});
	it('cobra el anticipo con céntimos en Seaquarium y exige parejas en el vuelo doble', () => {
		const prices = compareTrips([sea, flight], { ...two, adults: 1 }).offers;
		expect(prices[0].amounts).toMatchObject({ total: 'US$125', deposit: 'US$31,25', balance: 'US$93,75' });
		expect(prices[1].amounts).toBeNull();
	});
	it('respeta cupos y no calcula diferencias para opciones sin precio', () => {
		const full = compareTrips([limon, { ...crossing, maxPassengers: 2 }], { ...two, children: 1, ages: [4] });
		expect(full.offers[1].amounts).toBeNull();
		expect(full.difference).toBe('');
		expect(compareTrips([limon], { ...two, adults: 0 }).offers[0].amounts).toBeNull();
	});
	it('calcula la tarifa por participante desde la edad mínima y no promete superar el límite del formulario', () => {
		const family = { ...two, children: 1, ages: [4] };
		expect(compareTrips([sea], family).offers[0].amounts).toBeNull();
		expect(compareTrips([sea], { ...family, ages: [5] }).offers[0].amounts?.total).toBe('US$375');
		expect(compareTrips([buggies], { ...family, adults: 1, ages: [5] }).offers[0].amounts?.total).toBe('US$80');
		expect(compareTrips([buggies], { ...family, adults: 30, children: 2, ages: [5, 5] }).offers[0].amounts).toBeNull();
	});
});
