import type { TourDetails } from '../../../data/tours/tours';
import { compareTrips, type TripRate } from '../destination/trip-comparison';

const saonaActivities = [
	['isla-saona/vip-4-playas', 'VIP 4 Playas'],
	['isla-saona/first-class', 'First Class'],
	['isla-saona/catamaran', 'Catamarán'],
] as const;

export function saonaChoices<T extends Pick<TourDetails, 'productKey'>>(catalog: T[]) {
	return saonaActivities.flatMap(([key, activity]) => {
		const tour = catalog.find(({ productKey }) => productKey === key);
		return tour ? [{ tour, activity }] : [];
	});
}

export function islandRate(tour: TourDetails, name: string): TripRate {
	return {
		name,
		slug: tour.tour.slug,
		price: tour.price,
		pricePer: tour.pricePer,
		deposit: tour.deposit,
		days: tour.days,
		pickupFees: tour.pickupFees,
		childPrice: tour.childPrice,
		minAge: tour.minAge,
		maxPassengers: tour.maxGroupSize ?? null,
		allowOwnTransport: true,
	};
}

export const priceRows = [
	{ field: 'subtotal', label: 'Excursión' },
	{ field: 'pickup', label: 'Traslado' },
	{ field: 'total', label: 'Total' },
	{ field: 'deposit', label: 'Anticipo' },
	{ field: 'balance', label: 'Saldo' },
] as const;

export function compareIslands(rates: TripRate[], zone: string, adults: number, ages: number[]) {
	const { offers, label, difference } = compareTrips(rates, {
		zone, adults, ages, children: ages.length, day: 'all', category: 'all',
	});
	const messages = offers.map(({ unavailable }, index) => {
		const rate = rates[index];
		if (!unavailable) return '';
		if (unavailable === 'Zona no disponible') return `No hay recogida para ${rate.name} en esta zona.`;
		if (unavailable === 'Consultar tarifa infantil' && rate.childPrice) {
			return `La tarifa infantil de ${rate.name} empieza a los ${rate.childPrice.fromAge} años. Consulta el precio para menores de esa edad.`;
		}
		return `${rate.name}. ${unavailable}.`;
	});
	const note = difference || messages.filter(Boolean).join(' ');
	const adultAges = rates.map(({ childPrice }) => childPrice ? childPrice.toAge + 1 : null);
	const childNote = adultAges.every(age => age === adultAges[0]) && adultAges[0]
		? `Desde los ${adultAges[0]} años se paga la tarifa de adulto.`
		: adultAges.map((age, i) => age
			? `En ${rates[i].name} se paga la tarifa de adulto desde los ${age} años.`
			: `En ${rates[i].name} los niños pagan la tarifa de adulto.`).join(' ');
	return {
		childNote,
		totals: offers.map(({ amounts }) => amounts?.total ?? 'Consultar'),
		deposits: offers.map(({ amounts }) => amounts?.deposit),
		label,
		note,
		announcement: [label, ...offers.map(({ amounts }, index) => amounts && `${rates[index].name} ${amounts.total}`), [note, ages.length && childNote].filter(Boolean).join(' ')].filter(Boolean).join('. '),
		rows: priceRows.map(({ field, label }) => ({
			field,
			label,
			hidden: zone === 'port' && (field === 'pickup' || field === 'subtotal'),
			values: offers.map(({ amounts }) => amounts?.[field] ?? '—'),
		})),
	};
}
