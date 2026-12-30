import { formatPrice } from '../../lib/format';
import type { TourDetails } from './tours';

export const catalinaContentDate = new Date('2026-12-27');

export const sharedBoatAnswer = 'Sí. Quienes hacen snorkel y quienes bucean salen juntos en barco desde el río Cumayasa. Cada grupo sigue su propio recorrido en el agua. Elige una fecha con disponibilidad para ambas actividades.';

export const catalinaFlightNote =
	'Para organizar el viaje, en Canoa proponemos dejar al menos 24 horas desde que sales del agua tras la última inmersión hasta el vuelo. Confirma el intervalo con el centro de buceo, porque puede ser mayor según las inmersiones.';

const baptismQuestion = '¿Puedo bucear sin certificado?';

export function baptismPrice(dive: TourDetails) {
	if (dive.productKey !== 'isla-catalina/buceo') return;
	const candidates = dive.faqs?.filter((faq) => faq.question === baptismQuestion);
	if (candidates?.length !== 1) return;
	const { answer } = candidates[0];
	if (answer.split('$').length !== 2) return;
	const match = /^Sí\. Pide por WhatsApp el bautismo de US\$([1-9]\d{0,3}(?:[.,]\d{2})?) por persona\.(?: |$)/u.exec(answer);
	if (match) return Number(match[1].replace(',', '.'));
}

export function divingPricesFromBavaro(dive: TourDetails) {
	const price = baptismPrice(dive);
	const pickup = dive.pickupFees?.bavaro;
	if (!price || !Number.isFinite(pickup)) return;
	return `Con recogida en Bávaro, el buceo con PADI cuesta ${formatPrice(dive.price + pickup)} y el bautismo, ${formatPrice(price + pickup)} por persona.`;
}

export function baptismAnswer(dive: TourDetails) {
	const price = baptismPrice(dive);
	if (!price) return 'Sí. Consulta por WhatsApp el precio del bautismo y la recogida en tu hotel. La reserva online requiere certificado PADI.';
	return [
		`Sí. El bautismo cuesta ${formatPrice(price)} por adulto sin traslado. Incluye instrucción y dos inmersiones.`,
		divingPricesFromBavaro(dive),
		'Pide el bautismo por WhatsApp. La reserva online requiere certificado PADI.',
	].filter(Boolean).join(' ');
}

export function divingFaqs(dive: TourDetails) {
	if (!baptismPrice(dive)) return dive.faqs;
	return dive.faqs.map((faq) => faq.question === baptismQuestion ? { ...faq, answer: baptismAnswer(dive) } : faq);
}

export function diveDescription(dive: TourDetails) {
	const price = baptismPrice(dive);
	const base = `${formatPrice(dive.price)} ${dive.priceUnit} PADI`;
	return price
		? `Dos inmersiones en El Muro y El Acuario. ${base} o ${formatPrice(price)} por adulto sin certificado. Traslado aparte. Bautismo por WhatsApp.`
		: `Dos inmersiones en El Muro y El Acuario. ${base} sin traslado. Para tu primera vez, consulta el bautismo por WhatsApp.`;
}

export function catalinaPrices(snorkel: TourDetails, dive: TourDetails) {
	const price = baptismPrice(dive);
	const baptism = price ? ` y el bautismo, ${formatPrice(price)}` : '';
	return `Desde el río Cumayasa, el snorkel cuesta ${formatPrice(snorkel.price)}, el buceo con PADI, ${formatPrice(dive.price)}${baptism}. Precios por adulto sin traslado.`;
}
