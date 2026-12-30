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

export function pickupTerms(tour: PickupTour, zones: PickupZone[]) {
	const included = zones.filter(({ id }) => tour.pickupFees[id] === 0);
	const fees = zones.map(({ id }) => tour.pickupFees[id]).filter((fee) => fee > 0);
	const byVehicle = tour.pricePer === 'group' && tour.productKey.startsWith('aventura/');
	const unit = byVehicle ? (tour.productKey === 'aventura/speed-boat' ? 'lancha' : 'vehículo') : 'persona';
	const charge = fees.length ? `desde ${formatPrice(Math.min(...fees))} por ${unit}` : '';
	const freeZones = zoneNames.format(included.map(({ name }) => name));
	const label = included.length ? `Incluida desde ${included[0].name}` : charge ? `Aparte, ${charge}` : 'Consultar disponibilidad';
	const summary = freeZones
		? `La recogida está incluida desde ${freeZones}.${charge ? ` En otras zonas hay un suplemento ${charge}.` : ''}`
		: charge ? `La recogida se paga aparte, ${charge} según la zona.` : 'Consulta la disponibilidad de recogida en tu hotel.';
	return { label, summary, freeZones, charge };
}

export function withPickupTerms(tour: TourDetails, zones: PickupZone[]): TourDetails {
	const { freeZones, charge } = pickupTerms(tour, zones);
	const includes = tour.includes.filter((line) => !catalogPickupLines.has(line.trim()));
	const excludes = tour.excludes.filter((line) => !catalogPickupLines.has(line.trim()));
	if (freeZones) includes.push(`Recogida desde ${freeZones}`);
	if (charge) excludes.push(freeZones ? `Suplemento de recogida en otras zonas, ${charge}` : `Recogida en el hotel, ${charge}`);
	return { ...tour, includes, excludes };
}
