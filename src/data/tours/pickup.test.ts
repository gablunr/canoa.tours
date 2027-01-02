import { describe, expect, it, vi } from 'vitest';
import { pickupAnswer, pickupTerms, withPickupTerms } from './pickup';
import { saonaDetails } from './saona';
import { searchDescription } from './search';
import { tourFaqs, tourOffers, type TourDetails } from './tours';

vi.mock('../../lib/tours/published-tours', () => ({
	publishedTourRows: [],
	publishedPickupZones: [
		{ slug: 'bavaro', name: 'Bávaro y Arena Gorda' },
		{ slug: 'macao', name: 'Macao' },
	],
}));
vi.mock('../../lib/tours/tour-rows', () => ({}));

const zones = [
	{ id: 'bavaro', name: 'Bávaro y Arena Gorda' },
	{ id: 'macao', name: 'Macao' },
	{ id: 'cap-cana', name: 'Cap Cana' },
	{ id: 'bayahibe', name: 'Bayahíbe y Dominicus' },
];

const privateTour = {
	destination: { id: 'isla-saona' }, productKey: 'isla-saona/privada', updatedAt: new Date('2026-12-27'),
	days: ['saturday'], pricePer: 'group', price: 450, deposit: 100, maxGroupSize: 6, meetingPoint: 'Puerto de Bayahíbe', itinerary: [],
	pickupFees: { bavaro: 0, macao: 20, 'cap-cana': 25 },
	includes: ['Almuerzo en la playa'], excludes: ['Recogida en el hotel, que se paga según tu zona', 'Propinas'],
	faqs: [{ question: '¿Qué pasa si somos más de 6?', answer: 'Consultar' }],
} as unknown as TourDetails;

describe('Información de recogida según las zonas del catálogo', () => {
	it('separa en la categoría los traslados incluidos y los suplementos según las tarifas de cada excursión', () => {
		const shared = { ...privateTour, shortName: 'Catamarán', pricePer: 'person' as const, pickupFees: { bavaro: 15, macao: 20 } };
		const privateBoat = { ...privateTour, shortName: 'Privada' };
		const answer = pickupAnswer([shared, { ...shared, shortName: 'First Class' }, privateBoat], zones);
		expect(answer).toContain('En Catamarán y First Class, la recogida cuesta US$15 por persona desde Bávaro y Arena Gorda');
		expect(answer).toContain('En Privada, la recogida está incluida desde Bávaro y Arena Gorda. Cuesta US$20 por persona desde Macao');
		expect(answer).not.toContain('Bayahíbe');
		expect(pickupAnswer([{ ...privateBoat, pickupFees: { bayahibe: 0 } }], zones)).toBe('En Privada, la recogida está incluida desde Bayahíbe y Dominicus.');
	});

	it('no agrupa iguales importes si se cobran por unidades distintas', () => {
		const boat = { ...privateTour, shortName: 'Speed boat', productKey: 'aventura/speed-boat', pickupFees: { bavaro: 10 } };
		const person = { ...boat, shortName: 'Parasailing', productKey: 'aventura/parasailing', pricePer: 'person' as const };
		const answer = pickupAnswer([boat, person], zones);
		expect(answer).toContain('En Speed boat, la recogida cuesta US$10 por lancha');
		expect(answer).toContain('En Parasailing, la recogida cuesta US$10 por persona');
	});

	it('separa la tarifa de la lancha privada del suplemento por pasajero', () => {
		const tour = withPickupTerms(saonaDetails(privateTour), zones);
		expect(tour.includes).toEqual(['Almuerzo en la playa', 'Recogida desde Bávaro y Arena Gorda']);
		expect(tour.excludes).toEqual(['Propinas', 'Suplemento de recogida en otras zonas, desde US$20 por persona']);
		expect(pickupTerms(tour, zones).summary).toContain('incluida desde Bávaro y Arena Gorda');
		const description = searchDescription(tour)!;
		expect(description).toContain('US$450 por grupo de hasta 6 personas');
		expect(description).toContain('Recogida incluida en Bávaro y Arena Gorda');
		expect(description.length).toBeLessThanOrEqual(160);
		expect(tourFaqs(tour).at(-1)?.answer).toContain('incluida desde Bávaro y Arena Gorda');
		expect(tourOffers(tour, '/isla-saona/privada')[0].description).toContain('incluida desde Bávaro y Arena Gorda');
	});

	it('refleja el cambio de capacidad y tarifa sin sumar un solo traslado a un grupo entero', () => {
		const tour = withPickupTerms(saonaDetails({ ...privateTour, maxGroupSize: 8, pickupFees: { bavaro: 14 } }), zones);
		expect(tour.includes).toEqual(['Almuerzo en la playa']);
		expect(tour.excludes).toContain('Recogida en el hotel, desde US$14 por persona');
		expect(tour.faqs[0].question).toContain('8 personas');
		expect(searchDescription(tour)).toContain('8 personas');
		expect(searchDescription(tour)).toContain('US$14 por persona');
		expect(searchDescription(tour)).not.toContain('US$464');
		expect(tourFaqs(tour).at(-1)?.answer).toContain('US$14 por persona');
		expect(tourOffers(tour, '/isla-saona/privada')[0].description).toContain('US$14 por persona');
	});

	it('no promete recogida donde no se ofrece ni inventa suplementos', () => {
		const tour = { ...privateTour, pickupFees: { bayahibe: 0 } };
		const terms = pickupTerms(tour, zones);
		expect(terms.summary).toBe('La recogida está incluida desde Bayahíbe y Dominicus.');
		expect(withPickupTerms(tour, zones).excludes).toEqual(['Propinas']);
		expect(searchDescription(tour)).not.toContain('Bávaro');
		expect(pickupTerms({ ...tour, pickupFees: {} }, zones).label).toBe('Consultar disponibilidad');
	});

	it('respeta la unidad de cobro de los vehículos y mantiene otros servicios', () => {
		const tour = withPickupTerms({
			...privateTour, productKey: 'aventura/speed-boat', pickupFees: { bavaro: 10, macao: 20 },
			includes: ['Traslado en lancha al arrecife'], excludes: ['Traslado opcional desde el hotel'],
		}, zones);
		expect(tour.includes).toContain('Traslado en lancha al arrecife');
		expect(tour.excludes).toEqual(['Recogida en el hotel, desde US$10 por lancha']);
		expect(pickupTerms(tour, zones).label).toContain('US$10 por lancha');
	});
});
