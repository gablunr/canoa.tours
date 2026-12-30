import { describe, expect, it } from 'vitest';
import { baptismAnswer, baptismPrice, catalinaPrices, divingFaqs, divingPricesFromBavaro } from './catalina';
import { searchDescription } from './search';
import type { TourDetails } from './tours';

function diveWith(answer: string, pickupFees: TourDetails['pickupFees'] = { bavaro: 10 }) {
	return {
		productKey: 'isla-catalina/buceo', price: 120, priceUnit: 'por buceador certificado', pickupFees,
		faqs: [{ question: '¿Puedo bucear sin certificado?', answer }, { question: '¿Dónde?', answer: 'En la isla.' }],
	} as TourDetails;
}

describe('Buceo en Catalina', () => {
	it('diferencia la tarifa online del bautismo y añade el mismo traslado a cada precio', () => {
		const dive = diveWith('Sí. Pide por WhatsApp el bautismo de US$130 por persona. Incluye instrucción.');
		expect(baptismPrice(dive)).toBe(130);
		expect(divingPricesFromBavaro(dive)).toContain('PADI cuesta US$130 y el bautismo, US$140');
		expect(searchDescription(dive)).toContain('US$120 por buceador certificado PADI o US$130 por adulto sin certificado');
		expect(searchDescription(dive)!.length).toBeLessThanOrEqual(160);
		expect(catalinaPrices({ ...dive, price: 65 }, dive)).toContain('US$65, el buceo con PADI, US$120 y el bautismo, US$130');
		expect(divingFaqs(dive)[0].answer).toContain('US$130 por adulto sin traslado');
		expect(divingFaqs(dive)[1]).toEqual(dive.faqs[1]);
		expect(dive.price).toBe(120);
		expect(dive.faqs[0].answer).toContain('US$130 por persona');
	});

	it('toma los importes de la ficha y las zonas sin deducirlos de la tarifa PADI', () => {
		const dive = diveWith('Sí. Pide por WhatsApp el bautismo de US$142,50 por persona.', { bavaro: 12 });
		expect(baptismPrice(dive)).toBe(142.50);
		expect(baptismAnswer(dive)).toContain('PADI cuesta US$132 y el bautismo, US$154,50');
		expect(baptismAnswer({ ...dive, pickupFees: {} })).not.toContain('Bávaro');
		expect(baptismPrice({ ...dive, productKey: 'isla-catalina/snorkel' })).toBeUndefined();
	});

	it.each([
		'',
		'El suplemento es de US$10.',
		'Sí. Pide por WhatsApp el bautismo de US$0 por persona.',
		'Sí. Pide por WhatsApp el bautismo de US$130 por persona. El nuevo precio es US$160.',
		'Sí. Pide por WhatsApp el bautismo de US$130 por persona con traslado.',
	])('si la tarifa no es inequívoca, remite a consulta y respeta la FAQ original (%s)', (answer) => {
		const dive = diveWith(answer);
		expect(baptismPrice(dive)).toBeUndefined();
		expect(divingFaqs(dive)).toEqual(dive.faqs);
		expect(baptismAnswer(dive)).not.toContain('US$');
		expect(searchDescription(dive)).toContain('consulta el bautismo por WhatsApp');
	});
});
