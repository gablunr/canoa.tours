import type { TourDetails } from './tours';

type Timing = Pick<TourDetails, 'pickupFrom' | 'pickupTo' | 'returnAt' | 'durationCategory'>;

export function minutes(value: string) {
	if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(value)) return NaN;
	const [h, m] = value.split(':').map(Number);
	return h * 60 + m;
}

// The return is on the next day only for evening departures. Never infer a
// 20+ hour trip from a malformed daytime schedule.
export function hotelMinutes(details: Timing) {
	const earliest = minutes(details.pickupFrom);
	const latest = minutes(details.pickupTo);
	let end = minutes(details.returnAt);
	if (details.durationCategory === 'night' && end < earliest && earliest >= 12 * 60) end += 24 * 60;
	if (!(earliest <= latest && latest < end)) return;
	return { min: end - latest, max: end - earliest };
}

const interval = (duration: number) => duration < 60
	? `${duration} min`
	: `${Math.floor(duration / 60)} h${duration % 60 ? ' ' + String(duration % 60).padStart(2, '0') : ''}`;

export function formatMinutesRange(min: number, max: number) {
	if (min === max) return interval(min);
	if (min % 60 === 0 && max % 60 === 0) return `${min / 60}–${max / 60} h`;
	return `${interval(min)}–${interval(max)}`;
}

export function hotelDuration(details: Timing) {
	const range = hotelMinutes(details);
	return range && formatMinutesRange(range.min, range.max);
}
