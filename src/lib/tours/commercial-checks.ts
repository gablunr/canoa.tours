import { usesAdultFareForChildren } from '../../data/tours/santo-domingo';
import type { Tables } from '../supabase/types';
import type { TourPriceRow } from './tour-rows';

type CatalogItem = Pick<Tables<'products'>, 'key' | 'pricing_mode' | 'min_age' | 'max_group_size' | 'deposit_type' | 'deposit_value'> & {
	product_pickup_zones: { fee_per_person: number }[];
	product_prices: TourPriceRow[];
};

export function commercialChecks(row: CatalogItem, content: Pick<Tables<'product_translations'>, 'includes' | 'excludes' | 'price_unit'>, today: string) {
	const issues: string[] = [];
	const group = row.pricing_mode === 'per_group';
	const current = row.product_prices.filter(rate => rate.valid_from <= today && (!rate.valid_to || rate.valid_to >= today));
	const base = current.filter(rate => rate.passenger_type === (group ? 'group' : 'adult'));
	const children = current.filter(rate => rate.passenger_type === 'child');
	if (!base.length) issues.push('Falta el precio vigente.');
	if (base.length > 1 || children.length > 1) issues.push('Hay tarifas que coinciden en las mismas fechas.');
	const child = children[0];
	if (child) {
		if (group || (row.min_age ?? 0) >= 18) issues.push('La tarifa infantil no corresponde a esta modalidad.');
		else if (usesAdultFareForChildren(row.key) && base[0]?.amount !== child.amount) issues.push('La reserva cobra la tarifa de adulto a los niños. Revisa el precio infantil guardado.');
		else if (child.min_age == null || child.max_age == null || child.min_age < (row.min_age ?? 0) || child.min_age > child.max_age) issues.push('Revisa las edades de la tarifa infantil.');
	}
	if (row.deposit_type === 'fixed' && [...base, ...children].some(rate => rate.amount < row.deposit_value)) issues.push('El anticipo supera una tarifa vigente.');
	const capacity = content.price_unit?.match(/hasta (\d+) personas/i)?.[1];
	if (group && capacity && row.max_group_size !== Number(capacity)) issues.push('La capacidad del grupo no coincide con el texto del precio.');
	const fees = row.product_pickup_zones;
	if (!fees.length) issues.push('No hay zonas de recogida configuradas.');
	const mentionsPickup = (line: string) => /^(recogida|traslado|transporte|ida y vuelta desde los hoteles)\b/i.test(line.trim()) && /hotel|bávaro|macao|zona|dominicus|uvero alto/i.test(line);
	if (fees.length && fees.every(zone => zone.fee_per_person > 0) && content.includes.some(mentionsPickup)) issues.push('La recogida figura incluida, pero todas las zonas tienen suplemento.');
	if (fees.length && fees.every(zone => zone.fee_per_person === 0) && content.excludes.some(mentionsPickup)) issues.push('La recogida figura excluida, pero todas las zonas están incluidas.');
	return issues;
}
