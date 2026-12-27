import { formatPrice } from '../../lib/format';
import type { TourDetails } from './tours';

export const samanaContentDate = new Date('2026-12-27');

export function samanaSeason(tour?: TourDetails) {
	const season = tour?.seasonal;
	if (!season) return 'En temporada de ballenas, el avistamiento sustituye la parada en Playa Esmeralda.';
	const child = season.childPrice === null ? '' : ` y ${formatPrice(season.childPrice)} por niño`;
	return `${season.label}, el avistamiento de ballenas sustituye la parada en Playa Esmeralda. El precio es de ${formatPrice(season.adultPrice)} por adulto${child}.`;
}
