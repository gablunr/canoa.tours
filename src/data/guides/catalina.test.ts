import { describe, expect, it, vi } from 'vitest';
import { tourDetails, type TourDetails } from '../tours/tours';
import { reviseCatalina } from './catalina';

vi.mock('../tours/tours', async () => ({
	tourDetails: [],
	tourDetailsHref: (tour: TourDetails) => '/' + tour.productKey,
	scheduleLabel: (await import('../tours/schedule-text')).scheduleLabel,
}));

vi.mock('../tours/destinations', () => ({ destinationHref: () => '/isla-catalina' }));

const guide = () => JSON.stringify(reviseCatalina({ answer: '', sections: [], faqs: [] }));

describe('Decisiones en pareja y en familia en Isla Catalina', () => {
	it('calcula cada traslado por separado y limita las salidas conjuntas a los días compartidos', () => {
		const trips = [
			{
				productKey: 'isla-catalina/snorkel', price: 65, deposit: 30, days: ['monday', 'saturday'],
				pickupFees: { bavaro: 10 }, childPrice: { amount: 45, fromAge: 4, toAge: 11 },
			},
			{
				productKey: 'isla-catalina/buceo', price: 120, deposit: 40, days: ['monday', 'tuesday'],
				minAge: 11, pickupFees: { bavaro: 15 },
				faqs: [{ question: '¿Puedo bucear sin certificado?', answer: 'Sí. Pide por WhatsApp el bautismo de US$130 por persona.' }],
			},
		] as unknown as TourDetails[];
		tourDetails.splice(0, tourDetails.length, ...trips);
		const content = guide();
		expect(content).toContain('US$205 en total');
		expect(content).toContain('US$210 con traslado');
		expect(content).toContain('US$220');
		expect(content).toContain('A los 11 años');
		expect(content).not.toContain('11 y los 11 años');
		expect(content).toContain('coinciden <strong>los lunes</strong>');
		trips[0].days = ['saturday'];
		expect(guide()).not.toContain('US$210 con traslado');
		trips[0].days = ['monday'];
		trips[0].pickupFees = {};
		expect(guide()).not.toContain('US$210 con traslado');
		expect(guide()).not.toContain('NaN');
	});
});
