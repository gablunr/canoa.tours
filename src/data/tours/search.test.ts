import { describe, expect, it } from 'vitest';
import { searchCopy, searchDescription } from './search';
import type { TourDetails } from './tours';

describe('Resultados de búsqueda con tarifas del operador', () => {
	for (const productKey of ['samana/3-maravillas', 'samana/cayo-levantado-el-limon', 'fiesta/party-boat', 'fiesta/coco-bongo', 'fiesta/imagine-cave', 'isla-catalina/snorkel', 'isla-catalina/buceo', 'aventura/buggies', 'aventura/buggies-predator', 'aventura/buggies-bayahibe', 'aventura/safari', 'aventura/parasailing', 'aventura/speed-boat', 'aventura/seaquarium']) {
		it(productKey, () => {
			const vehicle = /buggies|speed-boat/.test(productKey);
			const details = {
				productKey, price: 77, priceUnit: vehicle ? 'por vehículo' : 'por adulto',
				pickupFees: { bavaro: vehicle ? 0 : 7 },
			} as unknown as TourDetails;
			const copy = searchCopy(details);
			const summary = searchDescription(details)!;
			expect(copy.title.length).toBeLessThanOrEqual(60);
			expect(summary.length).toBeLessThanOrEqual(160);
			expect(summary).toContain('US$77');
			expect(summary).toContain(details.priceUnit);
			if (vehicle) expect(summary).not.toMatch(/por adulto|por persona/);
		});
	}
});
