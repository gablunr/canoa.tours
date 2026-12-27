import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tourDetails, type TourDetails } from '../tours/tours';
import { reviseFiesta } from './fiesta';

vi.mock('../tours/destinations', () => ({ destinationHref: () => '/fiesta-punta-cana' }));
vi.mock('../tours/tours', async () => ({
	tourDetails: [],
	tourDetailsHref: (details: TourDetails) => '/fiesta-punta-cana/' + details.tour.slug,
	clockLabel: (value: string) => value.replace(/^0/, ''),
	scheduleWhen: (await import('../tours/schedule-text')).scheduleWhen,
}));

const original = { answer: 'Original', faqs: [], sections: [] };

function trip(slug: string, returnAt: string) {
	return {
		productKey: 'fiesta/' + slug,
		tour: { slug },
		updatedAt: new Date('2026-09-27'),
		pickupFrom: '20:15',
		pickupTo: '20:45',
		returnAt,
		days: ['thursday', 'friday'],
		price: 97,
		deposit: 28,
		includes: ['Entrada', 'Acceso a todas las salas'],
		itinerary: [{ title: 'Fiesta en las salas', text: 'Todas las salas disponibles.', time: '23:00' }],
	} as unknown as TourDetails;
}

describe('Fiesta en Punta Cana', () => {
	beforeEach(() => {
		tourDetails.length = 0;
	});

	it('preserva la guía si falta alguna excursión', () => {
		expect(reviseFiesta(original)).toBe(original);
	});

	it('distingue la recogida de la hora del show y actualiza la guía con el catálogo', () => {
		const coco = trip('coco-bongo', '03:30');
		tourDetails.push(coco, trip('imagine-cave', '03:00'), trip('party-boat', '21:15'));
		const content = JSON.stringify(reviseFiesta(original));
		for (const text of ['20:15', '20:45', '3:30', 'Open Bar', 'Front Row', 'Drink Pack', 'Gold Member', 'US$97', 'US$28', 'jueves y viernes', '/fiesta-punta-cana#comparar']) {
			expect(content).toContain(text);
		}
		expect(content).not.toContain('23:00');
	});

	it('no promete un regreso a una hora concreta sin horarios ni traslados gratuitos para Imagine', () => {
		const coco = { ...trip('coco-bongo', ''), pickupFrom: '', pickupTo: '' };
		tourDetails.push(coco, trip('imagine-cave', ''), trip('party-boat', ''));
		const content = JSON.stringify(reviseFiesta(original));
		expect(content).toContain('se paga aparte');
		expect(content).toContain('El boleto indica la hora');
		expect(content).toContain('El regreso es de madrugada');
		expect(content).not.toMatch(/\d{1,2}:\d{2}|undefined/);
	});
});
