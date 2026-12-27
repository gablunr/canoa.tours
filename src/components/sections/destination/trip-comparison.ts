import type { TourDetails, Weekday } from '../../../data/tours/tours';
import { type Quote, quoteBooking, toCents } from '../../../lib/booking/pricing';
import { formatPrice } from '../../../lib/format';
import { priceBreakdown } from './saona-comparison';

export type TripRate = Pick<TourDetails, 'price' | 'pricePer' | 'deposit' | 'childPrice' | 'minAge' | 'pickupFees' | 'days'> & {
	slug: string;
	name: string;
	maxPassengers: number | null;
	allowOwnTransport: boolean;
	seasonal?: { adultPrice: number; childPrice: number | null };
};

export interface Selection {
	zone: string;
	day: 'all' | Weekday;
	category: string;
	adults: number;
	children: number;
	ages?: number[];
	whales?: boolean;
}

export const maxAdults = 30;
export const maxChildren = 20;
const firstChildAge = 3;
const lastChildAge = 11;

// Any age in a band has the same eligibility and fare on every trip.
export function childBands(rates: TripRate[], minAge: number): { from: number; to: number }[] {
	if (!Number.isInteger(minAge) || minAge < firstChildAge || minAge > lastChildAge) return [];
	const starts = new Set([minAge]);
	for (const { minAge: minimum = 0, childPrice } of rates) {
		if (minimum > lastChildAge) continue;
		if (minimum > minAge) starts.add(minimum);
		if (!childPrice) continue;
		for (const age of [childPrice.fromAge, childPrice.toAge + 1]) {
			if (age > Math.max(minAge, minimum) && age <= lastChildAge) starts.add(age);
		}
	}
	const ordered = [...starts].sort((a, b) => a - b);
	return ordered.map((from, i) => ({ from, to: (ordered[i + 1] ?? lastChildAge + 1) - 1 }));
}

export const adventureCategories = [
	{ value: 'all', label: 'Todas' },
	{ value: 'buggies', label: 'Buggies' },
	{ value: 'safari', label: 'Safari' },
	{ value: 'sea', label: 'Mar' },
];

function categoryOf(slug: string) {
	if (slug.startsWith('buggies')) return 'buggies';
	if (slug === 'safari') return 'safari';
	return 'sea';
}

const adultLabel = (n: number) => n === 1 ? '1 adulto' : `${n} adultos`;
const childLabel = (n: number) => n === 1 ? '1 niño' : `${n} niños`;

function breakdown(quote: Quote, adults: number, children: number, vehicle: string, fullFareChildren: number) {
	const amounts = priceBreakdown(quote, adults + children);
	const adultLine = quote.lines.find((line) => line.key === 'adults' || line.key === 'group')!;
	const childLine = quote.lines.find((line) => line.key === 'children');
	return {
		...amounts,
		share: children || vehicle || fullFareChildren ? '' : amounts.share,
		pickup: quote.pickupTotal === 0 ? 'Incluido' : amounts.pickup,
		adultLabel: vehicle || `${fullFareChildren ? adults + ' a tarifa completa' : adultLabel(adults)} × ${formatPrice(adultLine.unitAmount)}`,
		childLabel: childLine ? `${childLabel(children)} × ${formatPrice(childLine.unitAmount)}` : '',
		adults: formatPrice(adultLine.amount),
		children: childLine ? formatPrice(childLine.amount) : '',
	};
}

function tripOffer(rate: TripRate, { zone, adults, children, ages = [], whales, day, category }: Selection) {
	const blocked = (unavailable: string, visible = true) => ({ visible, amounts: null, unavailable, cents: undefined });
	if (day !== 'all' && !rate.days.includes(day)) return blocked('Sin salida', false);
	if (category !== 'all' && category !== categoryOf(rate.slug)) return blocked('', false);
	const pickupFeePerPerson = zone === 'port' && rate.allowOwnTransport ? 0 : rate.pickupFees[zone];
	const validAdults = Number.isInteger(adults) && adults >= 1 && adults <= maxAdults;
	const validChildren = Number.isInteger(children) && children >= 0 && children <= maxChildren;
	if (!Number.isFinite(pickupFeePerPerson)) return blocked(zone === 'port' ? 'Solo con recogida' : 'Zona no disponible');
	if (!validAdults || !validChildren) return blocked('Consultar tarifa');

	const passengers = adults + children;
	if (rate.maxPassengers !== null && passengers > rate.maxPassengers) return blocked(`Máximo ${rate.maxPassengers} personas`);
	if (ages.length !== children) return blocked('Revisa el número de niños');
	for (const age of ages) {
		if (!Number.isInteger(age) || age < firstChildAge || age > lastChildAge) return blocked('Revisa la edad');
	}
	let fullFareChildren = 0;
	if (children > 0) {
		const minimum = rate.minAge ?? 0;
		const youngest = Math.min(...ages);
		if (youngest < minimum) return blocked(`Desde ${minimum} años`);
		if (!rate.childPrice && passengers > maxAdults) return blocked(`Máximo ${maxAdults} personas`);
		if (rate.childPrice) {
			const { fromAge, toAge } = rate.childPrice;
			if (youngest < fromAge) return blocked('Consultar tarifa infantil');
			fullFareChildren = ages.filter((age) => age > toAge).length;
			if (adults + fullFareChildren > maxAdults) return blocked('Consultar grupo');
		}
	}
	const vehicle = rate.pricePer === 'group';
	const flight = rate.slug === 'parasailing';
	if ((vehicle || flight) && passengers % 2 !== 0) return blocked('Consultar precio');
	if (flight && children > adults) return blocked('Consulta los turnos');
	const seasonal = whales ? rate.seasonal : undefined;
	const quote = quoteBooking({
		pricingMode: vehicle ? 'per_group' : 'per_person',
		pickupPerGroup: vehicle,
		adultPrice: seasonal?.adultPrice ?? rate.price,
		childPrice: seasonal?.childPrice ?? rate.childPrice?.amount ?? null,
		adults: adults + fullFareChildren,
		children: children - fullFareChildren,
		infants: 0,
		depositType: 'fixed',
		depositValue: rate.deposit,
		pickupFeePerPerson,
		insurance: false,
		insurancePricePerPerson: 0,
		coupon: null,
	});
	const unit = vehicle ? (rate.slug === 'speed-boat' ? 'Lancha doble' : 'Buggy doble') : '';
	const amounts = breakdown(quote, adults + fullFareChildren, children - fullFareChildren, unit, fullFareChildren);
	return { visible: true, amounts, unavailable: '', cents: toCents(quote.total) };
}

export function compareTrips(rates: TripRate[], selection: Selection) {
	const { adults, children, zone } = selection;
	const offers = rates.map((rate) => tripOffer(rate, selection));
	const group = children ? `${adultLabel(adults)} y ${childLabel(children)}` : adultLabel(adults);
	const label = `Total para ${group} ${zone === 'port' ? 'sin traslado' : 'con recogida'}`;
	let difference = '';
	if (offers.length === 2) {
		const [a, b] = offers;
		if (a.cents !== undefined && b.cents !== undefined) {
			const delta = b.cents - a.cents;
			difference = delta === 0
				? 'Las dos opciones cuestan lo mismo.'
				: `${rates[1].name} cuesta ${formatPrice(Math.abs(delta) / 100)} ${delta > 0 ? 'más' : 'menos'}${adults + children > 1 ? ' en total' : ''}.`;
		}
	}
	return { offers, label, difference };
}
