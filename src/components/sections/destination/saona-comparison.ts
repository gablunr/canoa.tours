import { quoteBooking, toCents, type Quote } from '../../../lib/booking/pricing';
import { formatPrice } from '../../../lib/format';
import type { TourDetails } from '../../../data/tours/tours';

export type SaonaRate = Pick<TourDetails, 'price' | 'pricePer' | 'deposit' | 'pickupFees'> & {
	slug: string;
	maxGroupSize: number | null;
};

export const adultCounts = [1, 2, 3, 4, 5, 6];

export function saonaQuote(rate: SaonaRate, zone: string, adults: number) {
	if (!adultCounts.includes(adults)) return null;
	if (rate.maxGroupSize !== null && adults > rate.maxGroupSize) return null;
	const pickupFeePerPerson = zone === 'port' ? 0 : rate.pickupFees[zone];
	if (!Number.isFinite(pickupFeePerPerson)) return null;

	return quoteBooking({
		pricingMode: rate.pricePer === 'group' ? 'per_group' : 'per_person',
		adultPrice: rate.price,
		childPrice: null,
		adults,
		children: 0,
		infants: 0,
		depositType: 'fixed',
		depositValue: rate.deposit,
		pickupFeePerPerson,
		insurance: false,
		insurancePricePerPerson: 0,
		coupon: null,
	});
}

export function compareSaona(rates: SaonaRate[], zone: string, adults: number) {
	const quotes = rates.map((rate) => saonaQuote(rate, zone, adults));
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

export function groupLabel(adults: number, zone: string) {
	const group = adults === 1 ? '1 adulto' : `${adults} adultos`;
	return `Total para ${group} ${zone === 'port' ? 'sin traslado' : 'con traslado'}`;
}
