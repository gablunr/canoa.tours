import type { TourDetails } from './tours';

export const santoVipPassengers = 15;
export const santoContentDate = new Date('2026-12-27');

export const usesAdultFareForChildren = (productKey: string) =>
	productKey === 'santo-domingo/clasica' || productKey === 'santo-domingo/vip';

export const santoFamilyFare = 'Desde los 3 años se paga la tarifa de adulto. Los menores de 3 años viajan gratis.';

export function bookingGroupLimit(productKey: string, catalogLimit: number | null) {
	return productKey === 'santo-domingo/vip' ? Math.min(catalogLimit ?? santoVipPassengers, santoVipPassengers) : catalogLimit;
}

type Timing = Pick<TourDetails, 'pickupFrom' | 'pickupTo' | 'returnAt'>;

function minutes(value: string) {
	if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(value)) return NaN;
	const [h, m] = value.split(':').map(Number);
	return h * 60 + m;
}

export function santoDurationLabel(details: Timing) {
	const earliest = minutes(details.pickupFrom);
	const latest = minutes(details.pickupTo);
	const end = minutes(details.returnAt);
	if (!(earliest <= latest && latest < end)) return 'Día completo';
	const min = (end - latest) / 60;
	const max = (end - earliest) / 60;
	const hours = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 1 });
	return min === max ? `${hours(max)} h` : `${hours(min)}–${hours(max)} h`;
}

export function santoDetails(details: TourDetails): TourDetails {
	if (details.productKey !== 'santo-domingo/clasica' && details.productKey !== 'santo-domingo/vip') return details;
	const vip = details.productKey === 'santo-domingo/vip';
	const start = minutes(details.pickupFrom);
	const end = minutes(details.returnAt);
	const freeTime = details.itinerary.findIndex(({ title }) => /calle el conde|tiempo libre/i.test(title));
	const from = minutes(details.itinerary[freeTime]?.time ?? '');
	const until = minutes(details.itinerary[freeTime + 1]?.time ?? '');
	const leisure = freeTime >= 0 && until > from ? until - from : undefined;
	return {
		...details,
		updatedAt: new Date(Math.max(details.updatedAt.getTime(), santoContentDate.getTime())),
		durationHours: start < end ? (end - start) / 60 : details.durationHours,
		...(!vip && !details.images.length && { imageAlt: 'Los lagos de agua dulce del parque Los Tres Ojos en Santo Domingo Este' }),
		summary: vip
			? `Viaja en minibús con un grupo de hasta ${santoVipPassengers} personas. Entra al Alcázar de Colón y a la Catedral Primada con guía y almuerza en la Zona Colonial.`
			: 'Visita Los Tres Ojos, recorre la Zona Colonial a pie y disfruta de un buffet dominicano. Verás el Alcázar y la Catedral por fuera.',
		highlights: vip ? [
			`Minibús compartido de hasta ${santoVipPassengers} personas`,
			'Entrada a Los Tres Ojos',
			'Visita guiada al interior del Alcázar y la Catedral',
			'Almuerzo en restaurante con una bebida',
		] : [
			'Entrada a Los Tres Ojos',
			'Paseo guiado por la Zona Colonial',
			'Alcázar de Colón y Catedral Primada por fuera',
			'Almuerzo buffet dominicano',
		],
		meetingPoint: vip ? 'Recogida en minibús en tu hotel' : details.meetingPoint,
		faqs: [
			...details.faqs.filter(({ question }) => !/silla de ruedas/i.test(question)),
			...(leisure ? [{
				question: '¿Cuánto tiempo libre tendré en la Zona Colonial?',
				answer: `El itinerario deja unos ${leisure} minutos después de comer para pasear por El Conde. Antes de separarte del grupo, confirma con el guía dónde y a qué hora se reúne el grupo.`,
			}] : []),
			{
				question: '¿Qué parte del recorrido tiene escaleras?',
				answer: 'La bajada a los lagos de Los Tres Ojos tiene escaleras. En la Zona Colonial hay tramos de empedrado irregular. Si usas silla de ruedas, consúltanos antes de reservar para confirmar el acceso al vehículo y las alternativas en cada parada.',
			},
		],
	};
}
