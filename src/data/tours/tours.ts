import { samanaDetails, samanaSeason } from './samana';
import { divingFaqs, sharedBoatAnswer } from './catalina';
import { balanceDue } from '../../lib/tours/operator';
import { searchCopy, searchDescription } from './search';
import { formatPrice, latestDate } from '../../lib/format';
import type { SiteImage } from '../../lib/images';
import { publishedPickupZones, publishedTourRows } from '../../lib/tours/published-tours';
import { tourRowToDetails, type TourRow } from '../../lib/tours/tour-rows';
import type { OfferOptions, QuestionAndAnswer } from '../../lib/seo/structured-data';
import { cancellationInsurancePriceLabel, cancellationNoticeLabel } from '../booking/booking-policy';
import photoCredits from '../../assets/images/tours/credits.json';

import { santoDetails, santoDurationLabel, santoFamilyFare } from './santo-domingo';
import { hotelDuration } from './duration';
import { pickupTerms, withPickupTerms } from './pickup';
import { saonaDetails } from './saona';
import { departurePorts } from './departure-ports';
import { destinationImage, destinations, tourHref, type Destination, type Tour } from './destinations';
import { scheduleLabel, scheduleSentence, type Weekday } from './schedule-text';

const localPhotos = import.meta.glob<{ default: import('astro').ImageMetadata }>(
	'../../assets/images/tours/*.jpg', { eager: true },
);

export type DurationCategory = 'full-day' | 'half-day' | 'night';

export const durationCategories: DurationCategory[] = ['full-day', 'half-day', 'night'];

export const durationCategoryLabels: Record<DurationCategory, string> = {
	'full-day': 'Día completo',
	'half-day': 'Medio día',
	night: 'Noche',
};

export const durationCategorySlugs: Record<DurationCategory, string> = {
	'full-day': 'dia-completo',
	'half-day': 'medio-dia',
	night: 'noche',
};

export { scheduleLabel, scheduleSentence, scheduleWhen, weekdayLabel, weekdays, type Weekday } from './schedule-text';

export type PickupZoneId = string;

export interface PickupZone {
	id: PickupZoneId;
	name: string;
}

export const pickupZones: PickupZone[] = publishedPickupZones.map((zone) => ({ id: zone.slug, name: zone.name }));

export const includedPickupZone: PickupZone | undefined = pickupZones.find((zone) => zone.id === 'bavaro');

export const includedPickupZoneName = includedPickupZone?.name ?? '';

export type PickupFees = Record<PickupZoneId, number>;

export type PricePer = 'person' | 'group';

export type PregnancyPolicy = 'not-recommended' | 'allowed' | 'limited' | 'not-allowed';

export type DeparturePortKey = keyof typeof departurePorts;

export interface ChildPrice {
	amount: number;
	fromAge: number;
	toAge: number;
}

export interface ItineraryStep {
	time?: string;
	title: string;
	text: string;
}

export interface TourImageEntry {
	image: SiteImage;
	alt: string;
}

export interface TourDetails {
	destination: Destination;
	tour: Tour;
	productKey: string;
	title: string;
	shortName: string;
	summary: string;
	imageAlt: string;
	images: TourImageEntry[];
	highlights: string[];
	price: number;
	priceUnit: string;
	pricePer: PricePer;
	maxGroupSize?: number;
	childPrice?: ChildPrice;
	seasonal?: { featured?: boolean; active?: boolean; from: string; to: string; label: string; adultPrice: number; childPrice: number | null };
	deposit: number;
	durationCategory: DurationCategory;
	durationHours: number;
	days: Weekday[];
	pickupFrom: string;
	pickupTo: string;
	returnAt: string;
	port?: DeparturePortKey;
	meetingPoint: string;
	pickupFees: PickupFees;
	includes: string[];
	excludes: string[];
	itinerary: ItineraryStep[];
	bring: string[];
	minAge?: number;
	ageNote?: string;
	pregnancy: PregnancyPolicy;
	pregnancyMaxMonths?: number;
	wheelchair: boolean;
	faqs: QuestionAndAnswer[];
	bestFor: string;
	includesSummary: string;
	updatedAt: Date;
}

function detailsFromRow(row: TourRow): TourDetails[] {
	try {
		const details = tourRowToDetails(row, { destinations });
		const tour = details.destination.id === 'isla-saona' ? saonaDetails(details)
			: details.destination.id === 'santo-domingo' ? santoDetails(details) : details;
		// In the operator catalog the internal start time is used for booking cutoffs.
		// Only advertise hotel windows when an itinerary actually specifies times.
		if (tour === details && !tour.itinerary.some((step) => step.time)) {
			tour.pickupFrom = tour.pickupTo = tour.returnAt = '';
		}
		if (tour.destination.id === 'isla-catalina') {
			tour.faqs = tour.faqs.map((faq) => faq.question === '¿Podemos ir juntos si unos hacen snorkel y otros bucean?'
				? { ...faq, answer: sharedBoatAnswer } : faq);
		}
		const photo = localCover(tour);
		if (!tour.images.length && photo) tour.imageAlt = photo.alt;
		return [withPickupTerms(samanaDetails(tour), pickupZones)];
	} catch (error) {
		console.warn(`La excursión ${row.key} no sale en la web: ${error instanceof Error ? error.message : String(error)}`);
		return [];
	}
}

export const tourDetails: TourDetails[] = destinations.flatMap((destination) =>
	publishedTourRows.filter((row) => row.destination_slug === destination.slug).flatMap(detailsFromRow),
);

export const toursUpdatedAt = latestDate(tourDetails.map((details) => details.updatedAt));

export const destinationTourDetails = (destination: Destination) => tourDetails.filter((details) => details.destination.id === destination.id);

export const siblingTourDetails = (details: TourDetails) => destinationTourDetails(details.destination).filter((candidate) => candidate !== details);

export const tourDetailsHref = (details: TourDetails) => tourHref(details.destination, details.tour);

export const tourProductKey = (details: TourDetails) => details.productKey;

function localCover(details: TourDetails) {
	const slug = details.productKey === 'santo-domingo/clasica' ? 'los-tres-ojos' : details.tour.slug;
	const image = localPhotos[`../../assets/images/tours/${slug}.jpg`]?.default;
	const credit = photoCredits[slug as keyof typeof photoCredits];
	if (image && credit) return { image, alt: 'alt' in credit ? credit.alt : details.imageAlt };
}

export const tourPhoto = (details: TourDetails): SiteImage | undefined =>
	details.images[0]?.image ?? localCover(details)?.image ?? destinationImage(details.destination);

export const tourPhotoAlt = (details: TourDetails) => details.images[0]?.alt || details.imageAlt || details.title;

export const tourCountText = (count: number) => `${count} ${count === 1 ? 'excursión' : 'excursiones'}`;

export const toursByDuration = Object.fromEntries(
	durationCategories.map((category) => [category, tourDetails.filter((details) => details.durationCategory === category)]),
) as Record<DurationCategory, TourDetails[]>;

export const pickupIncluded = (details: TourDetails) => Object.values(details.pickupFees).includes(0);

const paidPickupFees = (details: TourDetails) => Object.values(details.pickupFees).filter((fee) => fee > 0);

export const lowestPickupFee = (details: TourDetails) => {
	const fees = paidPickupFees(details);
	return fees.length > 0 ? Math.min(...fees) : 0;
};

export const pickupFeeLabel = (fee: number) => (fee === 0 ? 'Sin cargo' : `${formatPrice(fee)} por persona`);

export const pickupLabel = (details: TourDetails) => pickupTerms(details, pickupZones).label;

export const pickupSummary = (details: TourDetails) => pickupTerms(details, pickupZones).summary;

export const tourDeparture = (details: TourDetails) => (details.port ? `Embarque en ${departurePorts[details.port].port}` : 'Recogida en tu hotel');

export const meetingPointTitle = (details: TourDetails) => (details.port ? 'Punto de embarque' : 'Punto de salida');

export const priceLabel = (details: TourDetails) => `${formatPrice(details.price)} ${details.priceUnit}`;

export const childPriceLabel = (details: TourDetails): string | undefined =>
	details.childPrice &&
	`Niños de ${details.childPrice.fromAge} a ${details.childPrice.toAge} años: ${formatPrice(details.childPrice.amount)}`;

export const depositLabel = (details: TourDetails) =>
	`${formatPrice(details.deposit)} ${details.pricePer === 'group' ? details.priceUnit : 'por persona'}`;

export const durationLabel = (details: TourDetails) => details.destination.id === 'santo-domingo'
	? santoDurationLabel(details)
	: details.destination.id === 'isla-saona'
		? `${durationCategoryLabels[details.durationCategory]} (${details.durationHours} h)`
		: details.durationHours ? `${durationCategoryLabels[details.durationCategory]} (${hotelDuration(details) ?? details.durationHours + ' h'})` : durationCategoryLabels[details.durationCategory];

export const clockLabel = (time: string) => time.replace(/^0/, '');

export const pickupWindowLabel = (details: TourDetails) =>
	`Entre las ${clockLabel(details.pickupFrom)} y las ${clockLabel(details.pickupTo)}, según tu hotel`;

export const returnLabel = (details: TourDetails) => `Hacia las ${clockLabel(details.returnAt)}`;

export const minAgeLabel = (details: TourDetails) => (details.minAge ? `Desde ${details.minAge} años` : 'Sin edad mínima');

export const pregnancyLabel = (details: TourDetails) =>
	details.pregnancy === 'not-recommended' ? 'No recomendada' : details.pregnancy === 'allowed' ? 'Sí' : details.pregnancy === 'limited' ? `Hasta los ${details.pregnancyMaxMonths} meses` : 'No';

export const wheelchairLabel = (details: TourDetails) => (details.wheelchair ? 'Sí' : 'No');

const placeNames = ['Punta Cana', 'Bávaro', 'Bayahibe'];

export const tourHeading = (details: TourDetails) => {
	const editorial = searchCopy(details)?.heading;
	if (editorial) return editorial;
	if (details.destination.id === 'santo-domingo' && !details.title.includes('Punta Cana')) return `${details.title} desde Punta Cana`;
	const needsPlace = details.destination.kind !== 'place' && !placeNames.some((place) => details.title.includes(place));
	return needsPlace ? `${details.title} en Punta Cana` : details.title;
};

export const tourSeoTitle = (details: TourDetails) => searchCopy(details)?.title ?? tourHeading(details);

export const tourSeoDescription = (details: TourDetails) => {
	const editorial = searchDescription(details);
	if (editorial) return editorial;
	const withPrice = `${details.summary} Desde ${priceLabel(details)}.`;
	return withPrice.length <= 160 ? withPrice : details.summary;
};

export const destinationToursTitle = (destination: Destination) =>
	destination.kind === 'place' ? `Excursiones a ${destination.name}` : `Excursiones de ${destination.name.toLowerCase()}`;

export const siblingToursTitle = (destination: Destination) =>
	destination.kind === 'place' ? `Otras excursiones a ${destination.name}` : `Otras excursiones de ${destination.name.toLowerCase()}`;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function tourNotes(details: TourDetails): string[] {
	if (details.destination.id === 'santo-domingo') return [];
	return [
		...(details.pregnancy === 'allowed'
			? ['Apta para embarazadas']
			: details.pregnancy === 'limited'
				? [`Embarazadas hasta ${details.pregnancyMaxMonths} meses`]
				: []),
		...(details.wheelchair ? ['Accesible en silla de ruedas'] : []),
	];
}

export interface TourFact {
	label: string;
	value: string;
	note?: string;
}

function reservationTerms(details: TourDetails) {
	return `Anticipo de ${depositLabel(details)}. El resto, ${balanceDue(details.productKey)}.`;
}

function fareSummary(details: TourDetails) {
	const family = details.destination.id === 'santo-domingo' ? santoFamilyFare : childPriceLabel(details);
	return family ? `${priceLabel(details)}. ${family.replace(/\.$/, '')}.` : `${priceLabel(details)}.`;
}

export function tourFacts(details: TourDetails): TourFact[] {
	const santo = details.destination.id === 'santo-domingo';

	return [
		{ label: details.seasonal ? 'Precio habitual' : 'Precio', value: fareSummary(details) },
		...(details.seasonal ? [{ label: 'Temporada de ballenas', value: samanaSeason(details) }] : []),
		{ label: 'Reserva online', value: reservationTerms(details) },
		{ label: !details.returnAt || details.destination.id === 'isla-saona' ? 'Duración' : 'Tiempo estimado desde el hotel', value: durationLabel(details) },
		{ label: 'Días de salida', value: scheduleLabel(details.days) },
		...(details.returnAt ? [
			{ label: 'Recogida aproximada', value: pickupWindowLabel(details) },
			{ label: 'Regreso aproximado', value: returnLabel(details) },
		] : [{ label: 'Horario', value: 'Te confirmamos la hora según el hotel.' }]),
		{ label: meetingPointTitle(details), value: details.meetingPoint },
		{ label: 'Recogida en el hotel', value: pickupSummary(details) },
		{ label: 'Edad mínima', value: details.ageNote ? `${minAgeLabel(details)}. ${details.ageNote}` : minAgeLabel(details) },
		{ label: 'Embarazadas', value: santo ? 'Consulta con el operador antes de reservar' : pregnancyLabel(details) },
		{ label: 'Silla de ruedas', value: santo ? 'Confirma el acceso al vehículo. Hay escaleras para bajar a los lagos de Los Tres Ojos.' : wheelchairLabel(details) },
	];
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

function pickupAnswer(details: TourDetails) {
	const pickup = pickupSummary(details);
	return details.pickupFrom && pickupIncluded(details)
		? `${pickup} Te recogemos ${lowerFirst(pickupWindowLabel(details))}.`
		: pickup;
}

export function tourFaqs(details: TourDetails): QuestionAndAnswer[] {
	return [
		...(details.productKey === 'isla-catalina/buceo' ? divingFaqs(details) : details.faqs),
		{
			question: `¿Cuánto cuesta ${details.title}?`,
			answer: `Desde ${fareSummary(details)} ${details.seasonal ? samanaSeason(details) + ' ' : ''}Reserva online con un anticipo de ${depositLabel(details)} y paga el resto ${balanceDue(details.productKey)}.`,
		},
		{ question: '¿Incluye la recogida en el hotel?', answer: pickupAnswer(details) },
	];
}

export const weatherFaq: QuestionAndAnswer = {
	question: '¿Qué pasa si hace mal tiempo?',
	answer: `Si el clima no deja salir, movemos la excursión al siguiente día disponible sin costo. Con el seguro de cancelación (${cancellationInsurancePriceLabel} por persona) también puedes cancelar hasta ${cancellationNoticeLabel} antes y te devolvemos el importe de la excursión, sin incluir el seguro.`,
};

function tourLogistics(details: TourDetails) {
	const meeting = details.meetingPoint ? `${meetingPointTitle(details)}: ${details.meetingPoint.replace(/\.$/, '')}. ` : '';
	return `${capitalize(scheduleSentence(details.days))}. ${meeting}${pickupSummary(details)}`;
}

export function tourCatalogSummary(details: TourDetails) {
	return [
		tourSeoDescription(details),
		`${details.seasonal ? 'Precio habitual' : 'Precio'}: ${fareSummary(details)}`,
		...(details.seasonal ? [samanaSeason(details)] : []),
		`${durationLabel(details)}. ${tourLogistics(details)}`,
		`Reserva online según disponibilidad. ${reservationTerms(details)}`,
	];
}

export function tourOffers(details: TourDetails, url: string): OfferOptions[] {
	const child = details.childPrice;
	const terms = `${tourLogistics(details)} ${reservationTerms(details)}`;
	const season = details.seasonal ? ` ${samanaSeason(details)}` : '';
	const description = (price: string) => `${details.seasonal ? 'Precio habitual de ' : ''}${price}.${season} ${terms}`;

	return [
		{
			url,
			checkCalendar: true,
			price: details.price,
			name: details.title,
			description: description(priceLabel(details)),
			unitText: details.priceUnit,
		},
		...(child
			? [
					{
						url,
						checkCalendar: true,
						price: child.amount,
						description: description(`${formatPrice(child.amount)} por niño de ${child.fromAge} a ${child.toAge} años`),
						name: `Niños de ${child.fromAge} a ${child.toAge} años`,
						unitText: `por niño de ${child.fromAge} a ${child.toAge} años`,
					},
				]
			: []),
	];
}
