import { formatPrice } from '../../lib/format';
import { toCents } from '../../lib/booking/pricing';
import type { TourDetails } from '../../data/tours/tours';

export type CatalogRate = Pick<TourDetails, 'price' | 'priceUnit' | 'pricePer' | 'pickupFees' | 'childPrice'>;

export function catalogPrice(rate: CatalogRate, zone: string, groupSize: number, vehicle = false) {
	if (!zone) return { amount: rate.price, unit: rate.priceUnit, pickup: 'Depende del hotel', child: rate.childPrice?.amount };
	const fee = rate.pickupFees[zone];
	if (!Number.isFinite(fee)) return { amount: null, unit: '', pickup: 'Zona no disponible' };
	const group = rate.pricePer === 'group' && !vehicle;
	const amount = (toCents(rate.price) + toCents(fee) * (group ? groupSize : 1)) / 100;
	const unit = group ? `por grupo de ${groupSize} ${groupSize === 1 ? 'persona' : 'personas'}` : rate.priceUnit;
	const pickup = fee === 0 ? 'Sin cargo' : `${formatPrice(fee)} por ${vehicle ? 'vehículo' : 'persona'} ya incluidos`;
	const child = rate.childPrice && (toCents(rate.childPrice.amount) + toCents(fee)) / 100;
	return { amount, unit, pickup, child };
}
