import { formatPrice } from '../../lib/format';
import type { PickupZone, TourDetails } from './tours';

type PickupTour = Pick<TourDetails, 'pickupFees' | 'pricePer' | 'productKey'>;
const zoneNames = new Intl.ListFormat('es');
const catalogPickupLines = new Set([
	'Recogida en el hotel, que se paga según tu zona',
	'Recogida en hoteles de Bávaro, Arena Gorda, Macao y Uvero Alto',
	'Recogida en Bávaro',
	'Ida y vuelta desde los hoteles de Punta Cana',
	'Traslado desde el hotel, disponible con suplemento',
	'Traslado al muelle desde el hotel, disponible con suplemento',
	'Traslado si reservas desde el embarque',
	'Traslado al hotel si reservas solo la entrada',
	'Traslado desde hoteles de Bayahíbe y Dominicus',
	'Traslado opcional desde el hotel',
	'Traslado desde Bávaro, Arena Gorda, Macao y Uvero Alto',
]);

function pickupUnit(tour: PickupTour) {
	const byVehicle = tour.pricePer === 'group' && tour.productKey.startsWith('aventura/');
	return byVehicle ? (tour.productKey === 'aventura/speed-boat' ? 'lancha' : 'vehículo') : 'persona';
}

export function pickupTerms(tour: PickupTour, zones: PickupZone[]) {
	const included = zones.filter(({ id }) => tour.pickupFees[id] === 0);
	const fees = zones.map(({ id }) => tour.pickupFees[id]).filter((fee) => fee > 0);
	const charge = fees.length ? `desde ${formatPrice(Math.min(...fees))} por ${pickupUnit(tour)}` : '';
	const freeZones = zoneNames.format(included.map(({ name }) => name));
	const label = included.length ? `Incluida desde ${included[0].name}` : charge ? `Aparte, ${charge}` : 'Consultar disponibilidad';
	const summary = freeZones
		? `La recogida está incluida desde ${freeZones}.${charge ? ` En otras zonas hay un suplemento ${charge}.` : ''}`
		: charge ? `La recogida se paga aparte, ${charge} según la zona.` : 'Consulta la disponibilidad de recogida en tu hotel.';
	return { label, summary, freeZones, charge };
}

export function pickupAnswer(tours: (PickupTour & { shortName: string })[], zones: PickupZone[]) {
	const areas = (group: PickupZone[]) => zoneNames.format(group.flatMap(({ name }) => name.split(' y ')));
	const groups = Map.groupBy(tours, (tour) => {
		const fees = zones.map(({ id }) => tour.pickupFees[id]);
		return JSON.stringify([fees, fees.some((fee) => fee > 0) ? pickupUnit(tour) : null]);
	});
	return [...groups.values()].map((group) => {
		const tour = group[0];
		const names = zoneNames.format(group.map(({ shortName }) => shortName.replace('Bayahibe', 'Bayahíbe')));
		const served = zones.filter(({ id }) => Number.isFinite(tour.pickupFees[id]));
		if (!served.length) return `Para ${names}, consúltanos con el nombre de tu hotel.`;
		const rates = Map.groupBy(served, ({ id }) => tour.pickupFees[id]);
		const included = rates.get(0);
		const paid = [...rates.entries()].filter(([fee]) => fee > 0).sort(([a], [b]) => a - b)
			.map(([fee, places], index) => `${formatPrice(fee)}${index === 0 ? ` por ${pickupUnit(tour)}` : ''} desde ${areas(places)}`);
		const free = included ? `está incluida desde ${areas(included)}.` : '';
		const charges = paid.length ? `${included ? ' Cuesta' : 'cuesta'} ${zoneNames.format(paid)}.` : '';
		return `En ${names}, la recogida ${free}${charges}`;
	}).join(' ');
}

export function withPickupTerms(tour: TourDetails, zones: PickupZone[]): TourDetails {
	const { freeZones, charge } = pickupTerms(tour, zones);
	const includes = tour.includes.filter((line) => !catalogPickupLines.has(line.trim()));
	const excludes = tour.excludes.filter((line) => !catalogPickupLines.has(line.trim()));
	if (freeZones) includes.push(`Recogida desde ${freeZones}`);
	if (charge) excludes.push(freeZones ? `Suplemento de recogida en otras zonas, ${charge}` : `Recogida en el hotel, ${charge}`);
	return { ...tour, includes, excludes };
}
