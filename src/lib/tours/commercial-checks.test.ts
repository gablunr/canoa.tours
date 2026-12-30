import { expect, it } from 'vitest';
import { commercialChecks } from './commercial-checks';

const rate = { passenger_type: 'adult', amount: 79, min_age: null, max_age: null, valid_from: '2026-01-01', valid_to: null } as const;
const child = { ...rate, passenger_type: 'child', amount: 59, min_age: 3, max_age: 10 } as const;
const tour = {
	key: 'isla-saona/vip-4-playas', pricing_mode: 'per_person', min_age: null, max_group_size: null,
	deposit_type: 'fixed', deposit_value: 20, product_prices: [rate, child], product_pickup_zones: [{ fee_per_person: 15 }],
} as const;
const check = (options: Partial<Parameters<typeof commercialChecks>[0]> = {}, includes: string[] = [], excludes: string[] = []) =>
	commercialChecks({ ...tour, product_prices: [...tour.product_prices], product_pickup_zones: [...tour.product_pickup_zones], ...options }, { includes, excludes, price_unit: 'por adulto' }, '2026-12-29');

it('ignora periodos ajenos y permite recogida mixta', () => {
	expect(check({ product_prices: [rate, child, { ...child, valid_from: '2027-01-01' }, { ...child, valid_to: '2026-12-28' }] })).toEqual([]);
	expect(check({ product_pickup_zones: [{ fee_per_person: 0 }, { fee_per_person: 15 }] }, ['Recogida en Bávaro'])).toEqual([]);
});
it('detecta contradicciones de transporte sin marcar los traslados entre playas', () => {
	expect(check({}, ['Traslado desde el hotel'])).toHaveLength(1);
	expect(check({}, ['Traslado entre playas'])).toEqual([]);
	expect(check({ product_pickup_zones: [{ fee_per_person: 0 }] }, [], ['Recogida en el hotel'])).toHaveLength(1);
});
it('detecta tarifas inconsistentes con el cobro y la edad mínima', () => {
	expect(check({ key: 'santo-domingo/clasica' })[0]).toContain('adulto');
	expect(check({ min_age: 5 })[0]).toContain('edades');
	expect(check({ deposit_value: 60 })[0]).toContain('anticipo');
	expect(check({ product_prices: [rate, rate] })[0]).toContain('fechas');
	expect(check({ product_prices: [] })[0]).toContain('precio');
});
