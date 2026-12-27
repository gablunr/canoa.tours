import { formatPrice } from '../../lib/format';
import type { Faq } from '../booking/faq';
import { pickupZonesLink } from '../site/navigation';
import { samanaSeason } from './samana';
import { destinations, lowestFromPrice, type Destination } from './destinations';
import {
	destinationTourDetails,
	priceLabel,
	scheduleLabel,
	tourCountText,
	tourDetails,
	toursByDuration,
	weekdays,
	type DurationCategory,
	type TourDetails,
} from './tours';

const listFormat = new Intl.ListFormat('es', { type: 'conjunction' });

const titles = (items: TourDetails[]) => listFormat.format(items.map((details) => details.title));

export const catalogTitle = 'Precios y días de salida de las excursiones en Punta Cana';

export const catalogSeoTitle = 'Excursiones en Punta Cana: precios y días de salida';

export const catalogIntro = `Compara ${tourCountText(tourDetails.length)} desde ${formatPrice(lowestFromPrice)} por persona. Elige la zona de tu hotel para ver cuánto pagas con la recogida.`;

export const catalogDescription = `${tourCountText(tourDetails.length)} desde Punta Cana a Isla Saona, Samaná, Santo Domingo y más, desde ${formatPrice(lowestFromPrice)}. Compara precios, duración y días de salida.`;

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

const sharedDurationSentences: Record<DurationCategory, string> = {
	'full-day': 'Todas duran el día entero.',
	'half-day': 'Todas duran medio día.',
	night: 'Todas son de noche.',
};

function departureDaysSentence(tours: TourDetails[]) {
	const days = weekdays.filter((day) => tours.some((details) => details.days.includes(day)));
	return days.length > 0 ? `Salen ${lowerFirst(scheduleLabel(days))}.` : '';
}

function sharedDurationSentence(tours: TourDetails[]) {
	const [first] = tours;
	return first && tours.every((details) => details.durationCategory === first.durationCategory) ? sharedDurationSentences[first.durationCategory] : '';
}

const withSentence = (text: string, sentence: string) => (sentence ? `${text} ${sentence}` : text);

type GroupIntro = string | ((tours: TourDetails[]) => string);

const groupIntros: Partial<Record<string, GroupIntro>> = {
	'isla-saona': 'Día entero saliendo de Bayahíbe, en catamarán, lancha VIP o lancha privada.',
	samana: (tours) => withSentence(`Combina Cayo Levantado con El Limón o elige 3 Maravillas para visitar Montaña Redonda y Playa Esmeralda. ${samanaSeason(tours.find((tour) => tour.tour.slug === '3-maravillas'))}`, departureDaysSentence(tours)),
	'santo-domingo': 'La Zona Colonial y Los Tres Ojos, a dos horas y media por autopista.',
	'isla-catalina': 'Snorkel o buceo en el arrecife, con salida desde Cumayasa.',
	'aventura-punta-cana': (tours) => withSentence('Buggies, safari, parasailing o speed boat.', sharedDurationSentence(tours)),
	'fiesta-punta-cana': 'De día, fiesta en barco con snorkel. De noche, Coco Bongo o Imagine Cave.',
};

function groupIntro(destination: Destination, tours: TourDetails[]) {
	const intro = groupIntros[destination.slug];
	if (intro === undefined) return destination.details;
	return typeof intro === 'string' ? intro : intro(tours);
}

export interface CatalogGroup {
	destination: Destination;
	anchor: string;
	intro: string;
	tours: TourDetails[];
}

export const catalogGroups: CatalogGroup[] = destinations.map((destination) => {
	const tours = destinationTourDetails(destination);
	return { destination, anchor: destination.slug, intro: groupIntro(destination, tours), tours };
});

const personTours = tourDetails.filter((details) => details.pricePer === 'person');

const lowestPersonPrice = personTours.length > 0 ? Math.min(...personTours.map((details) => details.price)) : 0;

const cheapestTours = personTours.filter((details) => details.price === lowestPersonPrice);

const cheapestFullDay = toursByDuration['full-day']
	.filter((details) => details.pricePer === 'person')
	.reduce<TourDetails | undefined>((cheapest, details) => (cheapest === undefined || details.price < cheapest.price ? details : cheapest), undefined);

const cheapestFullDaySentence = cheapestFullDay ? ` El día completo más barato es ${cheapestFullDay.title}, desde ${priceLabel(cheapestFullDay)}.` : '';

const confirmedAccess = tourDetails.filter((details) => details.destination.id !== 'santo-domingo');
const pregnancyAllowed = confirmedAccess.filter((details) => details.pregnancy === 'allowed');

const pregnancyLimitedMonths = [...new Set(confirmedAccess.flatMap((details) => (details.pregnancy === 'limited' && details.pregnancyMaxMonths ? [details.pregnancyMaxMonths] : [])))];

const pregnancyLimitedSentences = pregnancyLimitedMonths.map(
	(months) =>
		`Hasta los ${months} meses de embarazo se admiten en ${titles(confirmedAccess.filter((details) => details.pregnancy === 'limited' && details.pregnancyMaxMonths === months))}.`,
);

const dailyTours = tourDetails.filter((details) => new Set(details.days).size === weekdays.length);

export const catalogFaqs: Faq[] = [
	{
		question: '¿Cuál es la excursión más barata en Punta Cana?',
		answer: `Antes de sumar el traslado, ${titles(cheapestTours)} ${cheapestTours.length === 1 ? 'cuesta' : 'cuestan'} ${formatPrice(lowestPersonPrice)} por persona.${cheapestFullDaySentence}`,
	},
	{
		question: '¿Qué excursiones son de medio día?',
		answer: `Son de medio día ${titles(toursByDuration['half-day'])}. De noche salen ${titles(toursByDuration.night)}.`,
	},
	{
		question: '¿Qué excursiones incluyen la recogida en el hotel?',
		answer: 'La entrada de Coco Bongo incluye el transporte de ida y vuelta desde los hoteles de Punta Cana. En Imagine Cave y el party boat es opcional y depende de la zona. Selecciona dónde te alojas en la comparativa para ver qué excursiones te recogen en el hotel y cuánto cuesta el traslado.',
		link: pickupZonesLink,
	},
	{
		question: '¿Qué excursiones pueden hacer embarazadas?',
		answer: [`En ${titles(pregnancyAllowed)} el operador admite embarazadas.`, ...pregnancyLimitedSentences, 'Para las demás excursiones, consulta las condiciones de admisión antes de reservar.'].join(' '),
	},
	{
		question: '¿Qué excursiones son accesibles en silla de ruedas?',
		answer: `En ${titles(confirmedAccess.filter((details) => details.wheelchair))} se admite silla de ruedas. En la ruta a El Limón hay embarques y escalones. En Santo Domingo hay escaleras en Los Tres Ojos. Consúltanos antes de reservar para confirmar qué tramos puedes hacer y cómo se accede al vehículo.`,
	},
	{
		question: '¿Qué excursiones salen todos los días?',
		answer: `Salen todos los días ${titles(dailyTours)}. Las demás tienen días fijos, que ves en la comparativa de esta página y en cada ficha.`,
	},
];
