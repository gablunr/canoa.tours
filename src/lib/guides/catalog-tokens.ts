import { baptismPrice } from '../../data/tours/catalina';
import { scheduleLabel, scheduleWhen } from '../../data/tours/schedule-text';
import { saonaPortDeadline, vipPassengers } from '../../data/tours/saona';
import { santoDurationLabel, santoVipPassengers } from '../../data/tours/santo-domingo';
import type { TourDetails } from '../../data/tours/tours';
import { quoteBooking } from '../booking/pricing';
import { formatPrice } from '../format';

type CatalogTokens = Readonly<Record<string, string>>;
type TourLabels = {
	durationLabel: (tour: TourDetails) => string;
	pickupSummary: (tour: TourDetails) => string;
	tourDetailsHref: (tour: TourDetails) => string;
};

const pattern = /\{\{\s*((?:tour|quote|catalog):[^{}\s]+)\s*\}\}/g;

export function unknownCatalogTokens(text: string, tokens: CatalogTokens) {
	return [...new Set([...text.matchAll(pattern)].map(match => match[1]).filter(key => !Object.hasOwn(tokens, key)))];
}

export function fillCatalogTokens(text: string, tokens: CatalogTokens) {
	return text.replace(pattern, (_, key: string) => {
		if (!Object.hasOwn(tokens, key)) throw new Error(`Marcador de catálogo desconocido: {{${key}}}`);
		return tokens[key];
	});
}

function pairFromBavaro(tour: TourDetails) {
	return quoteBooking({
		pricingMode: tour.pricePer === 'group' ? 'per_group' : 'per_person',
		adultPrice: tour.price,
		childPrice: null,
		adults: 2,
		children: 0,
		infants: 0,
		depositType: 'fixed',
		depositValue: tour.deposit,
		pickupFeePerPerson: tour.pickupFees.bavaro ?? null,
		pickupPerGroup: tour.productKey === 'aventura/speed-boat',
		insurance: false,
		insurancePricePerPerson: 0,
		coupon: null,
	});
}

export function createCatalogTokens(tours: readonly TourDetails[], labels?: TourLabels): Record<string, string> {
	const tokens: Record<string, string> = {
		'catalog:saonaPortDeadline': saonaPortDeadline,
		'catalog:vipPassengers': String(vipPassengers),
		'catalog:santoVipPassengers': String(santoVipPassengers),
	};
	const pairs = new Map<string, ReturnType<typeof pairFromBavaro>>();
	for (const tour of tours) {
		const pair = pairFromBavaro(tour);
		if (!pair.pickupPending) pairs.set(tour.productKey, pair);
		const child = tour.childPrice;
		const season = tour.seasonal;
		const fee = tour.pickupFees.bavaro;
		const fields = {
			title: tour.title,
			href: labels?.tourDetailsHref(tour),
			duration: labels?.durationLabel(tour),
			pickupSummary: labels?.pickupSummary(tour),
			hours: tour.durationHours,
			pickupFrom: tour.pickupFrom?.replace(/^0/, ''),
			pickupTo: tour.pickupTo?.replace(/^0/, ''),
			returnAt: tour.returnAt?.replace(/^0/, ''),
			days: scheduleLabel(tour.days),
			when: scheduleWhen(tour.days),
			minAge: tour.minAge,
			capacity: tour.maxGroupSize,
			price: formatPrice(tour.price),
			price2: formatPrice(2 * tour.price),
			price4: formatPrice(4 * tour.price),
			deposit: formatPrice(tour.deposit),
			childFrom: child?.fromAge,
			childTo: child?.toAge,
			afterChild: child && child.toAge + 1,
			childPrice: child && formatPrice(child.amount),
			family: child && formatPrice(2 * tour.price + child.amount),
			season: season?.label,
			seasonPrice: season && formatPrice(season.adultPrice),
			seasonChild: season?.childPrice != null ? formatPrice(season.childPrice) : undefined,
			bavaroFee: fee != null ? formatPrice(fee) : undefined,
			bavaroAdult: fee != null ? formatPrice(tour.price + fee) : undefined,
			bavaroFamily: fee != null && child ? formatPrice(2 * tour.price + child.amount + 3 * fee) : undefined,
			pairTotal: pair.pickupPending ? undefined : formatPrice(pair.total),
			pairPickup: pair.pickupPending ? undefined : formatPrice(pair.pickupTotal),
			pairDeposit: pair.pickupPending ? undefined : formatPrice(pair.depositAmount),
			pairBalance: pair.pickupPending ? undefined : formatPrice(pair.balanceAmount),
			halfBalance: pair.pickupPending ? undefined : formatPrice(pair.balanceAmount / 2),
		};
		for (const [field, value] of Object.entries(fields)) {
			if (value != null) tokens[`tour:${tour.productKey}:${field}`] = String(value);
		}
	}

	const find = (key: string) => tours.find(tour => tour.productKey === key);
	const classic = find('santo-domingo/clasica');
	if (classic) tokens['catalog:santoDuration'] = santoDurationLabel(classic);
	const vip = find('isla-saona/vip-4-playas');
	const snorkel = find('isla-catalina/snorkel');
	const dive = find('isla-catalina/buceo');
	if (snorkel && vip) {
		const extra = snorkel.days.filter(day => !vip.days.includes(day));
		if (extra.length) tokens['catalog:catalinaWithoutVip'] = scheduleWhen(extra);
	}
	if (snorkel && dive) {
		const common = snorkel.days.filter(day => dive.days.includes(day));
		if (common.length) tokens['catalog:catalinaTogether'] = scheduleWhen(common);
		if (snorkel.childPrice && dive.minAge) tokens['catalog:catalinaAge'] = String(Math.max(snorkel.childPrice.fromAge, dive.minAge));
		const baptism = baptismPrice(dive);
		const fee = dive.pickupFees.bavaro;
		const companion = snorkel.price + snorkel.pickupFees.bavaro;
		if (baptism) {
			tokens['quote:baptism'] = formatPrice(baptism);
			if (fee != null) tokens['quote:baptismBavaro'] = formatPrice(baptism + fee);
			if (common.length && fee != null && Number.isFinite(companion)) tokens['quote:snorkelBaptism'] = formatPrice(companion + baptism + fee);
		}
		if (common.length && fee != null && Number.isFinite(companion)) tokens['quote:snorkelDive'] = formatPrice(companion + dive.price + fee);
	}

	const first = find('isla-saona/first-class');
	const catamaran = find('isla-saona/catamaran');
	if (first && catamaran) tokens['quote:upgradePair'] = formatPrice(2 * (first.price - catamaran.price));
	const island = pairs.get('isla-saona/catamaran');
	const speed = pairs.get('aventura/speed-boat');
	const night = pairs.get('fiesta/coco-bongo');
	if (island && speed) {
		const total = island.total + speed.total;
		const paid = island.depositAmount + speed.depositAmount;
		tokens['quote:saonaSpeed'] = formatPrice(total);
		tokens['quote:saonaSpeedEach'] = formatPrice(total / 2);
		tokens['quote:saonaSpeedDeposit'] = formatPrice(paid);
		tokens['quote:saonaSpeedDepositEach'] = formatPrice(paid / 2);
		tokens['quote:saonaSpeedBalance'] = formatPrice(total - paid);
		tokens['quote:saonaSpeedPlus30'] = formatPrice(total + 30);
		tokens['quote:speedPlus30'] = formatPrice(speed.total + 30);
		if (night) {
			tokens['quote:saonaCoco'] = formatPrice(island.total + night.total);
			tokens['quote:saonaSpeedCoco'] = formatPrice(total + night.total);
			tokens['quote:saonaSpeedCocoDeposit'] = formatPrice(paid + night.depositAmount);
			tokens['quote:saonaSpeedCocoBalance'] = formatPrice(total - paid + night.balanceAmount);
		}
	}
	return tokens;
}
