import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tourDetails, type TourDetails } from '../tours/tours';
import { reviseCatalina } from './catalina';
import { reviseSamana } from './samana';

vi.mock('../tours/tours', async () => ({
	tourDetails: [],
	tourDetailsHref: (tour: TourDetails) => '/' + tour.productKey,
	clockLabel: (time: string) => time.replace(/^0/, ''),
	scheduleLabel: (await import('../tours/schedule-text')).scheduleLabel,
}));

vi.mock('../tours/destinations', () => ({ destinationHref: (destination: { id: string }) => '/' + destination.id }));

const original = { answer: 'Original', faqs: [], sections: [] };

function trip(productKey: string, returnAt: string, price: number) {
	return {
		productKey,
		destination: { id: productKey.split('/')[0] },
		updatedAt: new Date('2026-09-27'),
		pickupFrom: '05:00',
		pickupTo: '06:00',
		returnAt,
		durationCategory: 'full-day',
		days: ['thursday', 'saturday'],
		price,
		deposit: 15,
		bring: ['Toalla', 'Pastilla para el mareo'],
		itinerary: [],
	} as unknown as TourDetails;
}

describe('Guías de Samaná y Catalina', () => {
	beforeEach(() => {
		tourDetails.length = 0;
	});

	it('conserva la guía publicada cuando no hay dos rutas disponibles', () => {
		expect(reviseSamana(original)).toBe(original);
		expect(reviseCatalina(original)).toBe(original);
	});

	it('usa las paradas y precios de Samaná y ofrece ambas rutas sin recomendar medicamentos', () => {
		const boat = { ...trip('samana/3-maravillas', '20:00', 119), seasonal: {
			from: '2027-01-15', to: '2027-03-15', label: 'Temporada', adultPrice: 135, childPrice: 91,
		} };
		const road = trip('samana/cayo-levantado-el-limon', '20:30', 101);
		tourDetails.push(boat, road);
		const content = JSON.stringify(reviseSamana(original));
		expect(content).toContain('Playa Esmeralda');
		expect(content).toContain('US$135');
		expect(content).not.toContain('por carretera');
		expect(content).toContain('US$101');
		for (const tour of tourDetails) expect(content).toContain('/' + tour.productKey);
	});

	it('distingue el bautismo del snorkel y muestra las tarifas infantiles del catálogo', () => {
		const dive = { ...trip('isla-catalina/buceo', '17:30', 120), minAge: 10 };
		const snorkel = { ...trip('isla-catalina/snorkel', '17:30', 65), childPrice: { amount: 47, fromAge: 3, toAge: 11 } };
		tourDetails.push(dive, snorkel);
		const content = JSON.stringify(reviseCatalina(original));
		expect(content).toContain('US$47');
		expect(content).toContain('10 y los 11 años');
		for (const tour of tourDetails) expect(content).toContain('/' + tour.productKey);
	});
});
