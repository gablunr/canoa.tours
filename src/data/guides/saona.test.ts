import { expect, it, vi } from 'vitest';
import type { TourDetails } from '../tours/tours';
import { reviseSaona } from './saona';

vi.mock('../tours/tours', () => ({
	tourDetails: ['vip-4-playas', 'catamaran', 'first-class', 'privada'].map(slug => ({
		productKey: 'isla-saona/' + slug, tour: { slug }, price: 80, deposit: 20, pickupFees: { bavaro: 12 },
	})),
	tourDetailsHref: (tour: TourDetails) => '/' + tour.productKey,
	pickupSummary: (tour: TourDetails) => tour.tour.slug === 'privada' ? 'La recogida está incluida desde Bávaro y Arena Gorda.' : '',
}));

const original = { answer: 'Original', sections: [], faqs: [] };

it('separa anticipo, saldo y recogida de la privada en Saona', () => {
	const guide = reviseSaona(original, '/isla-catalina/guia');
	expect(guide.sections[0].blocks[0].type).toBe('list');
	expect(guide.tour?.tourSlug).toBe('vip-4-playas');
	const html = JSON.stringify(guide);
	for (const text of ['US$184', 'US$40', 'US$144', 'incluida desde Bávaro y Arena Gorda', '7:30', '/isla-catalina/guia', '40 pasajeros']) {
		expect(html).toContain(text);
	}
	expect(JSON.stringify(reviseSaona(original))).not.toContain('/isla-catalina/');
});
