import { formatPrice } from '../../lib/format';
import type { TourDetails } from './tours';

export const samanaContentDate = new Date('2026-12-30T00:07:00Z');

type Season = NonNullable<TourDetails['seasonal']>;
const date = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', timeZone: 'UTC' });

export function whaleDates({ from, to }: Pick<Season, 'from' | 'to'>) {
	const start = date.format(new Date(from)) + (from.slice(0, 4) === to.slice(0, 4) ? '' : ' de ' + from.slice(0, 4));
	return `Del ${start} al ${date.format(new Date(to))} de ${to.slice(0, 4)}`;
}

export function samanaSeason(tour?: TourDetails) {
	const season = tour?.seasonal;
	if (!season) return 'En temporada de ballenas, la salida para buscarlas sustituye la parada en Playa Esmeralda.';
	const child = season.childPrice === null ? '' : ` y ${formatPrice(season.childPrice)} por niño`;
	return `${season.label}, la salida para ver ballenas sustituye la parada en Playa Esmeralda. El precio es de ${formatPrice(season.adultPrice)} por adulto${child}.`;
}

export function whaleAnswer(season?: Season) {
	const dates = season ? `${season.label}, solo 3 Maravillas incluye la salida para buscar ballenas.` : 'Solo 3 Maravillas incluye la salida para buscar ballenas en temporada. Consulta las próximas fechas antes de reservar.';
	return `${dates} Son animales en libertad y no se puede garantizar el avistamiento.`;
}

export function whaleBadge(season?: Season) {
	return season?.featured ? `Ballenas por ${formatPrice(season.adultPrice)}` : undefined;
}

export function samanaDetails(tour: TourDetails): TourDetails {
	if (tour.productKey !== 'samana/3-maravillas') return tour;
	const dates = tour.seasonal?.label ?? 'En temporada de ballenas';
	const replaceDates = (text: string) => text.replace('Del 15 de enero al 15 de marzo', dates);
	return {
		...tour,
		summary: replaceDates(tour.summary),
		itinerary: tour.itinerary.map(step => ({ ...step, text: replaceDates(step.text) })),
		faqs: tour.faqs.map(faq => faq.question === '¿En qué fechas salen a ver ballenas?' ? { ...faq, answer: whaleAnswer(tour.seasonal) } : faq),
	};
}
