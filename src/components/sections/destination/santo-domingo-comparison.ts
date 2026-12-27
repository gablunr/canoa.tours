import { scheduleWhen, weekdayLabel, weekdays, weekdaysFromIso } from '../../../data/tours/schedule-text';
import type { TourDetails } from '../../../data/tours/tours';
import { quoteBooking, toCents } from '../../../lib/booking/pricing';
import { formatPrice } from '../../../lib/format';
import { priceBreakdown } from './saona-comparison';

export type SantoRate = Pick<TourDetails, 'price' | 'deposit' | 'pickupFees'> & {
	slug: string;
	name: string;
	days: number[];
	maxPassengers: number | null;
};

export const maxAdults = 30;
export const maxChildren = 20;

const adultsText = (count: number) => count === 1 ? '1 adulto' : `${count} adultos`;
const childrenText = (count: number) => count === 1 ? '1 niño' : `${count} niños`;

export function santoDepartures(rates: SantoRate[]) {
	return weekdays
		.map((day, i) => ({ id: i + 1, name: weekdayLabel(day) }))
		.filter(({ id }) => rates.some((rate) => rate.days.includes(id)));
}

function santoOffer(rate: SantoRate, zone: string, adults: number, day: string, children = 0) {
	const pickupFeePerPerson = rate.pickupFees[zone];
	const scheduled = day === 'all' || rate.days.includes(Number(day));
	if (!scheduled) return { scheduled, amounts: null, unavailable: 'Sin salida' };
	if (rate.maxPassengers !== null && adults + children > rate.maxPassengers) return { scheduled, amounts: null, unavailable: `Máximo ${rate.maxPassengers} personas` };
	const validAdults = Number.isInteger(adults) && adults >= 1 && adults <= maxAdults;
	const validChildren = Number.isInteger(children) && children >= 0 && children <= maxChildren;
	if (!validAdults || !validChildren || !Number.isFinite(pickupFeePerPerson)) {
		return { scheduled, amounts: null, unavailable: 'Sin tarifa' };
	}

	const quote = quoteBooking({
		pricingMode: 'per_person',
		adultPrice: rate.price,
		childPrice: null,
		adults,
		children,
		infants: 0,
		depositType: 'fixed',
		depositValue: rate.deposit,
		pickupFeePerPerson,
		insurance: false,
		insurancePricePerPerson: 0,
		coupon: null,
	});
	const adultLine = quote.lines.find((line) => line.key === 'adults')!;
	const childLine = quote.lines.find((line) => line.key === 'children');
	const amounts = {
		...priceBreakdown(quote, adults + children),
		adultLabel: `${adultsText(adults)} × ${formatPrice(adultLine.unitAmount)}`,
		childLabel: childLine ? `${childrenText(children)} × ${formatPrice(childLine.unitAmount)}` : '',
		adults: formatPrice(adultLine.amount),
		children: childLine ? formatPrice(childLine.amount) : '',
	};
	if (children > 0) amounts.share = '';
	if (pickupFeePerPerson === 0) amounts.pickup = 'Incluido';
	return { scheduled, amounts, cents: toCents(quote.total) };
}

export function compareSanto(rates: SantoRate[], zone: string, adults: number, day: string, children = 0) {
	const offers = rates.map((rate) => santoOffer(rate, zone, adults, day, children));
	const classic = rates.findIndex((rate) => rate.slug === 'clasica');
	const vip = rates.findIndex((rate) => rate.slug === 'vip');
	const classicTotal = offers[classic]?.cents;
	const vipTotal = offers[vip]?.cents;
	const adultsLabel = adultsText(adults);
	const group = children ? `${adultsLabel} y ${childrenText(children)}` : adultsLabel;
	let difference = '';
	if (classicTotal !== undefined && vipTotal !== undefined) {
		const delta = vipTotal - classicTotal;
		difference = delta === 0
			? 'Las dos cuestan lo mismo.'
			: `La VIP cuesta ${formatPrice(Math.abs(delta) / 100)} ${delta > 0 ? 'más' : 'menos'}${adults + children > 1 ? ' en total' : ''}.`;
	}
	const scheduled = rates.filter((_, i) => offers[i].scheduled);
	let schedule = '';
	if (scheduled.length === 1) schedule = `Solo sale la ${scheduled[0].name}.`;
	if (scheduled.length === 2) {
		const common = weekdaysFromIso(scheduled[0].days.filter((id) => scheduled[1].days.includes(id)));
		if (common.length) schedule = day === 'all' ? `Las dos salen ${scheduleWhen(common)}.` : 'Ese día salen las dos.';
	}
	return { offers, label: `Total para ${group} con recogida`, schedule, difference };
}
