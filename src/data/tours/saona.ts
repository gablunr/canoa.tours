import type { TourDetails } from './tours';

export const saonaPortDeadline = '7:30';
export const vipPassengers = 40;
export const saonaContentDate = new Date('2026-12-30T00:13:42Z');

export const sharedSaona = (details: TourDetails) =>
	details.destination.id === 'isla-saona' && details.pricePer === 'person';

export function saonaDetails(details: TourDetails): TourDetails {
	if (details.destination.id !== 'isla-saona') return details;

	const updatedAt = new Date(Math.max(details.updatedAt.getTime(), saonaContentDate.getTime()));
	const meetingPoint = sharedSaona(details)
		? `Puerto de Bayahíbe. Si vas por tu cuenta, llega a más tardar a las ${saonaPortDeadline} de la mañana.`
		: details.meetingPoint.replace('Bayahibe', 'Bayahíbe');
	const itinerary = details.itinerary.map((step) => ({
		...step,
		title: step.title.replaceAll('Bayahibe', 'Bayahíbe'),
		text: step.text.replaceAll('Bayahibe', 'Bayahíbe'),
	}));
	const base = { ...details, meetingPoint, itinerary, updatedAt };
	if (details.productKey === 'isla-saona/privada' && details.maxGroupSize) {
		const capacity = details.maxGroupSize;
		return {
			...base,
			priceUnit: `por grupo de hasta ${capacity} personas`,
			faqs: details.faqs.map((faq) => /^¿Qué pasa si somos más de \d+/i.test(faq.question) ? {
				question: `¿Qué pasa si somos más de ${capacity} personas?`,
				answer: `Puedes reservar en línea para un máximo de ${capacity} personas, incluidos los bebés. Si son más, escríbenos antes de reservar para consultar las opciones y el precio.`,
			} : faq),
		};
	}
	if (details.tour.slug === 'catamaran') {
		return {
			...base,
			itinerary: itinerary.map((step) => ['Llegada a Isla Saona', 'Almuerzo en la playa', 'Piscina natural'].includes(step.title)
				? { ...step, time: undefined } : step),
		};
	}
	if (details.tour.slug !== 'vip-4-playas') return base;

	return {
		...base,
		summary: 'Ida y vuelta en lancha rápida desde Bayahíbe. Disfruta de más de seis horas de playa y cuatro paradas en total, incluida la piscina natural.',
		includesSummary: `Lancha de hasta ${vipPassengers} pasajeros, cuatro paradas con la piscina natural y almuerzo dominicano`,
		highlights: [
			'Más de seis horas de playa a lo largo del día',
			'Tres paradas en playas y una en la piscina natural',
			`Lancha rápida de ida y vuelta con un máximo de ${vipPassengers} pasajeros`,
			'Almuerzo dominicano en la playa',
		],
		includes: [
			'Lancha rápida de ida y vuelta',
			'Cuatro paradas en total, incluida la piscina natural',
			'Almuerzo de comida dominicana en la playa',
			...details.includes.filter((item) => !/^(Lancha rápida|Cuatro paradas|Parada en la piscina|Almuerzo)/i.test(item)),
		],
		itinerary: [
			{ title: 'Encuentro en el puerto de Bayahíbe', text: `Si vienes por tu cuenta, llega a más tardar a las ${saonaPortDeadline}. Si reservaste el traslado, sigue la hora de recogida de tu boleto.` },
			{ title: 'Dos playas de camino a Saona', text: 'Salimos en lancha rápida y paramos en dos calas para bañarnos.' },
			{ title: 'Playa y almuerzo en Isla Saona', text: 'En la tercera parada tienes tiempo para descansar, bañarte y almorzar. El menú dominicano puede incluir mangú o arroz con pollo.' },
			{ title: 'Piscina natural', text: 'La cuarta parada es el banco de arena de la piscina natural. Después volvemos en lancha rápida al puerto de Bayahíbe.' },
		],
		faqs: [
			{ question: '¿Cuántas personas van en la lancha?', answer: `La lancha lleva un máximo de ${vipPassengers} pasajeros.` },
			{ question: '¿La piscina natural cuenta como una de las cuatro paradas?', answer: 'Sí. Hacemos tres paradas en playas y una en la piscina natural. En total pasas más de seis horas en la playa.' },
			{ question: '¿Qué incluye el almuerzo?', answer: 'Servimos comida dominicana en la playa. El menú puede variar e incluir platos como mangú o arroz con pollo.' },
			...details.faqs.filter(({ question }) => !/cuántas personas|piscina natural|almuerzo/i.test(question)),
		],
	};
}
