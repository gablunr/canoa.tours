import { expect, it } from 'vitest';
import type { TourDetails } from '../../data/tours/tours';
import { createCatalogTokens, fillCatalogTokens, unknownCatalogTokens } from './catalog-tokens';

function tour(productKey: string, values: Partial<TourDetails> = {}) {
	return {
		productKey, price: 80, deposit: 20, pricePer: 'person',
		pickupFees: { bavaro: 12 }, days: ['monday'], ...values,
	} as TourDetails;
}

it('separa recogida, anticipo y saldo, incluso con una lancha de tarifa por grupo', () => {
	const saona = tour('isla-saona/catamaran');
	const lancha = tour('aventura/speed-boat', { pricePer: 'group', price: 90, deposit: 30 });
	const noche = tour('fiesta/coco-bongo', { pickupFees: { bavaro: 0 } });
	const prices = () => createCatalogTokens([saona, lancha, noche]);
	expect(prices()).toMatchObject({
		'tour:isla-saona/catamaran:pairTotal': 'US$184',
		'tour:isla-saona/catamaran:pairDeposit': 'US$40',
		'tour:isla-saona/catamaran:pairBalance': 'US$144',
		'tour:aventura/speed-boat:pairPickup': 'US$12',
		'quote:saonaSpeed': 'US$286',
		'quote:saonaSpeedEach': 'US$143',
		'quote:saonaSpeedCoco': 'US$446',
		'quote:saonaSpeedCocoDeposit': 'US$110',
		'quote:saonaSpeedCocoBalance': 'US$336',
	});
	lancha.price = 100;
	expect(prices()['quote:saonaSpeed']).toBe('US$296');
	lancha.pickupFees = {};
	expect(prices()['quote:saonaSpeed']).toBeUndefined();
});

it('compara edades, días comunes y precios de Catalina sin mezclar los suplementos', () => {
	const vip = tour('isla-saona/vip-4-playas', { childPrice: { fromAge: 3, toAge: 10, amount: 59 } });
	const snorkel = tour('isla-catalina/snorkel', {
		price: 65, days: ['monday', 'saturday'], childPrice: { amount: 45, fromAge: 4, toAge: 11 },
		pickupFees: { bavaro: 10 },
	});
	const dive = tour('isla-catalina/buceo', {
		price: 120, minAge: 11, days: ['monday', 'tuesday'], pickupFees: { bavaro: 15 },
		faqs: [{ question: '¿Puedo bucear sin certificado?', answer: 'Sí. Pide por WhatsApp el bautismo de US$130 por persona.' }],
	});
	const prices = () => createCatalogTokens([vip, snorkel, dive]);
	expect(prices()).toMatchObject({
		'tour:isla-saona/vip-4-playas:afterChild': '11',
		'tour:isla-catalina/snorkel:bavaroFamily': 'US$205',
		'catalog:catalinaAge': '11',
		'catalog:catalinaTogether': 'los lunes',
		'catalog:catalinaWithoutVip': 'los sábados',
		'quote:snorkelDive': 'US$210',
		'quote:snorkelBaptism': 'US$220',
	});
	snorkel.days = ['saturday'];
	expect(prices()['quote:snorkelDive']).toBeUndefined();
	snorkel.days = ['monday'];
	snorkel.pickupFees = {};
	expect(prices()['quote:snorkelBaptism']).toBeUndefined();
	expect(prices()['catalog:catalinaWithoutVip']).toBeUndefined();
	expect(JSON.stringify(prices())).not.toContain('NaN');
});

it('distingue la tarifa estacional de la habitual y la recogida de la hora de la fiesta', () => {
	const tokens = createCatalogTokens([
		tour('samana/3-maravillas', {
			price: 101, seasonal: {
				from: '2027-01-15', to: '2027-03-15', label: 'Enero a marzo', adultPrice: 135, childPrice: 95,
			},
		}),
		tour('fiesta/coco-bongo', {
			days: ['thursday', 'friday'], pickupFrom: '20:15', pickupTo: '20:45', returnAt: '03:30',
			itinerary: [{ title: 'Apertura', text: 'Entrada', time: '23:00' }],
		}),
	]);
	expect(tokens).toMatchObject({
		'tour:samana/3-maravillas:price': 'US$101',
		'tour:samana/3-maravillas:seasonPrice': 'US$135',
		'tour:samana/3-maravillas:seasonChild': 'US$95',
		'tour:fiesta/coco-bongo:days': 'Jueves y viernes',
		'tour:fiesta/coco-bongo:pickupFrom': '20:15',
		'tour:fiesta/coco-bongo:pickupTo': '20:45',
		'tour:fiesta/coco-bongo:returnAt': '3:30',
	});
	expect(Object.values(tokens)).not.toContain('23:00');
});

it('detecta una referencia retirada una sola vez y conserva los marcadores generales', () => {
	const tokens = createCatalogTokens([]);
	const text = '{{tour:aventura/buggies:price}} {{br}} {{tour:aventura/buggies:price}}';
	expect(unknownCatalogTokens(text, tokens)).toEqual(['tour:aventura/buggies:price']);
	expect(() => fillCatalogTokens(text, tokens)).toThrow('aventura/buggies');
	expect(fillCatalogTokens('{{br}} {{catalog:saonaPortDeadline}}', tokens)).toBe('{{br}} 7:30');
});
