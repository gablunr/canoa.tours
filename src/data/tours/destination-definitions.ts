import cayo from '../../assets/images/tours/cayo.jpg';
import type { ImageMetadata } from 'astro';
import { formatPrice } from '../../lib/format';
import { scheduleLabel, weekdaysFromIso } from './schedule-text';

export type DestinationId = 'isla-saona' | 'samana' | 'santo-domingo' | 'isla-catalina' | 'aventura' | 'fiesta';

export type DestinationKind = 'place' | 'activity';

export interface DestinationTourFacts {
	name: string;
	basePrice: number | null;
	isoWeekdays: readonly number[];
}

export interface DestinationDefinition {
	id: DestinationId;
	kind: DestinationKind;
	name: string;
	slug: string;
	image?: ImageMetadata;
	details: string | ((tours: DestinationTourFacts[]) => string);
}

const listFormat = new Intl.ListFormat('es', { type: 'conjunction' });

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function departureDaysText(tours: DestinationTourFacts[]) {
	const days = weekdaysFromIso(tours.flatMap((tour) => tour.isoWeekdays));
	return days.length > 0 ? lowerFirst(scheduleLabel(days)) : undefined;
}

function pricesFromText(tours: DestinationTourFacts[]) {
	const prices = tours.flatMap((tour) => (tour.basePrice === null ? [] : [`${lowerFirst(tour.name)} desde ${formatPrice(tour.basePrice)}`]));
	return prices.length > 0 ? upperFirst(listFormat.format(prices)) : undefined;
}

export const destinationDefinitions: readonly DestinationDefinition[] = [
	{
		id: 'isla-saona',
		kind: 'place',
		name: 'Isla Saona',
		slug: 'isla-saona',
		details: 'Día completo con embarque en el puerto de Bayahíbe.',
	},
	{
		id: 'samana',
		image: cayo,
		kind: 'place',
		name: 'Samaná',
		slug: 'samana',
		details: (tours) => {
			const days = departureDaysText(tours);
			return days ? `Cayo Levantado con El Limón o Montaña Redonda, salidas ${days}.` : 'Cayo Levantado con El Limón o Montaña Redonda.';
		},
	},
	{
		id: 'santo-domingo',
		kind: 'place',
		name: 'Santo Domingo',
		slug: 'santo-domingo',
		details: 'Los Tres Ojos y la Zona Colonial en un día desde Punta Cana.',
	},
	{
		id: 'isla-catalina',
		kind: 'place',
		name: 'Isla Catalina',
		slug: 'isla-catalina',
		details: (tours) => {
			const prices = pricesFromText(tours);
			return prices ? `${prices}. Embarque en el río Cumayasa.` : 'Embarque en el río Cumayasa.';
		},
	},
	{
		id: 'aventura',
		kind: 'activity',
		name: 'Aventura',
		slug: 'aventura-punta-cana',
		details: 'Buggies, safari, parasailing, speed boat y Seaquarium.',
	},
	{
		id: 'fiesta',
		kind: 'activity',
		name: 'Fiesta',
		slug: 'fiesta-punta-cana',
		details: 'Coco Bongo, Imagine Cave y party boat.',
	},
];
