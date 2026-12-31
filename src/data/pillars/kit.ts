import { publishedPath } from '../guides/guides';
import { destinationHref, findDestination, type DestinationId } from '../tours/destinations';
import { scheduleWhen, tourDetails, tourDetailsHref, weekdayLabel, weekdays, type TourDetails } from '../tours/tours';
import { formatPrice } from '../../lib/format';
import type { PillarCitedTourKey } from './cited-tours';

export { formatPrice } from '../../lib/format';
export { routes } from '../site/routes';
export { publishedPath };
export { pickupZonesLink } from '../site/navigation';
export { departurePorts, distanceLabel } from '../tours/departure-ports';
export { cancellationInsurancePriceLabel, cancellationNoticeLabel, maxDateChangesLabel } from '../booking/booking-policy';
export {
	priceLabel,
	childPriceLabel,
	depositLabel,
	durationLabel,
	scheduleLabel,
	scheduleSentence,
	scheduleWhen,
	pickupWindowLabel,
	returnLabel,
	clockLabel,
	minAgeLabel,
	lowestPickupFee,
} from '../tours/tours';

export function tourOf(productKey: PillarCitedTourKey): TourDetails {
	const details = tourDetails.find((candidate) => candidate.productKey === productKey);
	if (!details) throw new Error(`La excursión ${productKey} sale citada en una pilar y no está activa`);
	return details;
}

export const toursOf = (destinationId: DestinationId): TourDetails[] =>
	tourDetails.filter((details) => details.destination.id === destinationId);

export const tourPath = (details: TourDetails) => tourDetailsHref(details);

export const pillarPath = (destinationId: DestinationId) => destinationHref(findDestination(destinationId));

export function priceFromBavaro(tour?: TourDetails) {
	if (!tour || tour.pricePer !== 'person' || !Number.isFinite(tour.pickupFees.bavaro)) return undefined;
	return tour.price + tour.pickupFees.bavaro;
}

export const fromPriceOf = (destinationId: DestinationId) => formatPrice(findDestination(destinationId).fromPrice);

export const departureDaysOf = (destinationId: DestinationId) =>
	scheduleWhen(weekdays.filter((day) => toursOf(destinationId).some((details) => details.days.includes(day))));

export const link = (href: string, label: string) => `<a href="${href}">${label}</a>`;

export function guideNavLink(slug: string, label: string) {
	const href = publishedPath(slug);
	return href ? { href, label } : undefined;
}

export function guideParagraph(slug: string, label: string) {
	const href = publishedPath(slug);
	return href ? [{ type: 'paragraph' as const, html: link(href, label) }] : [];
}

export function weekdayRows(destinationId: DestinationId): string[][] {
	const listFormat = new Intl.ListFormat('es', { type: 'conjunction' });
	const tours = toursOf(destinationId);

	return weekdays.map((day) => {
		const names = tours.filter((details) => details.days.includes(day)).map((details) => details.tour.name);
		return [weekdayLabel(day), names.length > 0 ? listFormat.format(names) : 'Sin salidas'];
	});
}
