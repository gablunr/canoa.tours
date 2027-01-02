import { describe, expect, it } from 'vitest';
import { searchCopy, searchDescription } from './search';
import type { TourDetails } from './tours';

describe('Resultados de búsqueda con tarifas del operador', () => {
	for (const productKey of ['samana/3-maravillas', 'samana/cayo-levantado-el-limon', 'fiesta/party-boat', 'fiesta/coco-bongo', 'fiesta/imagine-cave', 'isla-catalina/snorkel', 'isla-catalina/buceo', 'aventura/buggies', 'aventura/buggies-predator', 'aventura/buggies-bayahibe', 'aventura/safari', 'aventura/parasailing', 'aventura/speed-boat', 'aventura/seaquarium']) {
		it(productKey, () => {
			const vehicle = /buggies|speed-boat/.test(productKey);
			const details = {
				productKey, days: ['saturday'], durationHours: 3, price: 77, priceUnit: vehicle ? 'por vehículo' : 'por adulto',
				pickupFees: { bavaro: vehicle ? 0 : 7 },
			} as unknown as TourDetails;
			const copy = searchCopy(details)!;
			const summary = searchDescription(details)!;
			expect(copy.title.length).toBeLessThanOrEqual(60);
			expect(summary.length).toBeLessThanOrEqual(160);
			expect(summary).toContain('US$77');
			expect(summary).toContain(details.priceUnit);
			if (vehicle) expect(summary).not.toMatch(/por adulto|por persona/);
		});
	}
});

describe('Textos de las fichas comerciales', () => {
	function tour(productKey: string, patch: Partial<TourDetails> = {}) {
		return { productKey, price: 80, priceUnit: 'por persona', pickupFees: { bavaro: 12 }, ...patch } as TourDetails;
	}

	for (const productKey of ['isla-saona/first-class', 'isla-saona/vip-4-playas', 'isla-saona/catamaran']) {
		it(`distingue el puerto y el traslado de ${productKey}`, () => {
			const copy = searchCopy(tour(productKey))!;
			expect(copy.title).toContain('US$80');
			expect(copy.description).toContain('US$92');
			expect(copy.description).toContain('Bayahíbe');
			expect(copy.description).toContain('Bávaro');
		});
	}

	it('distingue la única parada de snorkel de las inmersiones de buceo', () => {
		const summary = searchDescription(tour('isla-catalina/snorkel'));
		expect(summary).toContain('El Acuario');
		expect(summary).toContain('hora y media');
		expect(summary).toContain('Cumayasa');
		expect(summary).not.toMatch(/dos paradas|La Pared|La Romana/i);
	});

	it('conserva la unidad del grupo en Saona privada', () => {
		const details = tour('isla-saona/privada', { priceUnit: 'por grupo de hasta 6 personas' });
		expect(searchDescription(details)).toContain('US$80 por grupo de hasta 6 personas');
	});

	for (const variant of ['vip', 'clasica']) {
		it(`calcula el precio con recogida para Santo Domingo ${variant}`, () => {
			const details = tour('santo-domingo/' + variant);
			expect(searchCopy(details)).toMatchObject({ brandTitle: false, title: expect.stringContaining('Bávaro por US$92') });
			expect(searchCopy(tour(details.productKey, { pickupFees: {} }))?.title).not.toContain('Bávaro');
		});
	}

	it('actualiza las fechas de ballenas desde el calendario de tarifas', () => {
		const seasonal = { from: '2027-01-19', to: '2027-03-08', label: '', adultPrice: 110, childPrice: null };
		expect(searchDescription(tour('samana/3-maravillas', { seasonal }))).toContain('Del 19 de enero al 8 de marzo');
	});

	it('omite el precio de Bávaro cuando no existe la ruta', () => {
		expect(searchDescription(tour('isla-saona/first-class', { pickupFees: {} }))).not.toMatch(/Bávaro|NaN/);
	});
});
