import { quoteBooking, toCents, type Quote } from '../../../lib/booking/pricing';
import { formatPrice } from '../../../lib/format';
import type { TourDetails } from '../../../data/tours/tours';

export type SaonaRate = Pick<TourDetails, 'price' | 'pricePer' | 'deposit' | 'pickupFees' | 'childPrice'> & {
	slug: string;
	maxGroupSize: number | null;
};

export const adultCounts = [1, 2, 3, 4, 5, 6];

export const maxSaonaChildren = 20;

export function saonaQuote(rate: SaonaRate, zone: string, adults: number, ages: number[] = []) {
	if (!adultCounts.includes(adults)) return null;
	if (rate.maxGroupSize !== null && adults + ages.length > rate.maxGroupSize) return null;
	if (ages.length > maxSaonaChildren || ages.some((age) => !Number.isInteger(age) || age < 3 || age > 11)) return null;
	const child = rate.childPrice;
	if (child && ages.some((age) => age < child.fromAge)) return null;
	const fullFare = child ? ages.filter((age) => age > child.toAge).length : 0;
	const pickupFeePerPerson = zone === 'port' ? 0 : rate.pickupFees[zone];
	if (!Number.isFinite(pickupFeePerPerson)) return null;

	return quoteBooking({
		pricingMode: rate.pricePer === 'group' ? 'per_group' : 'per_person',
		adultPrice: rate.price,
		childPrice: child?.amount ?? null,
		adults: adults + fullFare,
		children: ages.length - fullFare,
		infants: 0,
		depositType: 'fixed',
		depositValue: rate.deposit,
		pickupFeePerPerson,
		insurance: false,
		insurancePricePerPerson: 0,
		coupon: null,
	});
}

export function compareSaona(rates: SaonaRate[], zone: string, adults: number, ages: number[] = []) {
	const quotes = rates.map((rate) => saonaQuote(rate, zone, adults, ages));
	const totalFor = (slug: string) => quotes[rates.findIndex((rate) => rate.slug === slug)]?.total;
	const catamaran = totalFor('catamaran');
	const vip = totalFor('vip-4-playas');
	let difference = '';
	if (catamaran !== undefined && vip !== undefined) {
		const delta = toCents(vip) - toCents(catamaran);
		difference = delta === 0
			? 'VIP 4 Playas y Catamarán cuestan lo mismo.'
			: `La VIP cuesta ${formatPrice(Math.abs(delta) / 100)} ${delta > 0 ? 'más' : 'menos'} que el catamarán.`;
	}
	return { quotes, difference };
}

export function priceBreakdown(quote: Quote, adults: number) {
	const cents = toCents(quote.total);
	const share = formatPrice(Math.round(cents / adults) / 100);
	return {
		total: formatPrice(quote.total),
		share: adults === 1 ? '' : `${cents % adults ? '≈ ' : ''}${share} por adulto`,
		subtotal: formatPrice(quote.subtotal),
		pickup: formatPrice(quote.pickupTotal),
		deposit: formatPrice(quote.depositAmount),
		balance: formatPrice(quote.balanceAmount),
	};
}

export const adultLabel = (n: number) => n === 1 ? '1 adulto' : `${n} adultos`;
export const childLabel = (n: number) => n === 1 ? '1 niño' : `${n} niños`;

export function travelerBreakdown(quote: Quote, adults: number, children: number, vehicle: string, fullFareChildren: number) {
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

export function saonaBreakdown(quote: Quote, adults: number, children = 0) {
	const group = quote.lines.some((line) => line.key === 'group');
	const childCount = quote.lines.find((line) => line.key === 'children')?.quantity ?? 0;
	const fullFare = group ? 0 : children - childCount;
	const amounts = travelerBreakdown(quote, adults + fullFare, childCount, group ? 'Lancha privada' : '', fullFare);
	if (group && !children) amounts.share = priceBreakdown(quote, adults).share;
	return amounts;
}

export function groupLabel(adults: number, zone: string, children = 0) {
	const group = children ? `${adultLabel(adults)} y ${childLabel(children)}` : adultLabel(adults);
	return `Total para ${group} ${zone === 'port' ? 'sin traslado' : 'con traslado'}`;
}
