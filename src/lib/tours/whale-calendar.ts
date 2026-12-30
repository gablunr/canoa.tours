import type { TourPriceRow } from './tour-rows';

const move = (day: string, offset: number) => {
	const date = new Date(day + 'T00:00:00Z');
	date.setUTCDate(date.getUTCDate() + offset);
	return date.toISOString().slice(0, 10);
};

export function whaleCalendar(prices: TourPriceRow[], today: string) {
	const adults = prices.filter(rate => rate.passenger_type === 'adult').sort((a, b) => a.valid_from.localeCompare(b.valid_from));
	const seasons = adults.flatMap((rate, index) => {
		const next = adults[index + 1];
		if (!rate.valid_to || !next || next.amount >= rate.amount || next.valid_from !== move(rate.valid_to, 1)) return [];
		if (rate.valid_from.slice(0, 4) !== rate.valid_to.slice(0, 4) || rate.valid_to.slice(5, 7) > '03') return [];
		return [{ preview: move(rate.valid_from, -30), from: rate.valid_from, to: rate.valid_to, after: next.valid_from }];
	});
	const window = seasons.find(period => period.to >= today);
	const lastChange = seasons.flatMap(({ preview, from, after }) => [preview, from, after]).filter(day => day <= today).sort().at(-1);
	return {
		window,
		featured: !!window && today >= window.preview,
		active: !!window && today >= window.from,
		lastChange,
	};
}
