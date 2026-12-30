import { periodFor, type Dataset, type ReportOptions } from './aggregate';
import type { GuideAssist } from './report';

type Journey = { first: number; guide?: GuideAssist; readAt: number; tours: Map<string, number>; booked: boolean };

export function guideAssists({ events, sales }: Dataset, { guides, tours, params, now }: ReportOptions): GuideAssist[] {
	const { start } = periodFor(params, now);
	const sessions = new Map<string, Journey | null>();
	const rows = new Map<string, GuideAssist>();
	for (const event of events) {
		const at = Date.parse(event.at);
		if (at > now || event.name === 'web_vital') continue;
		const label = guides?.get(event.path);
		const journey = sessions.get(event.session);
		if (journey === undefined) {
			sessions.set(event.session, at < start || label ? null : { first: at, readAt: 0, tours: new Map(), booked: false });
			continue;
		}
		if (!journey) continue;
		if (at === journey.first && label) sessions.set(event.session, null);
		if (event.name !== 'page_view' || at <= journey.first) continue;
		if (!journey.guide && label) {
			const row = rows.get(event.path) ?? { path: event.path, label, sessions: 0, viewed: 0, converted: 0 };
			rows.set(event.path, row);
			journey.guide = row;
			journey.readAt = at;
			row.sessions++;
		} else if (journey.guide && at > journey.readAt && tours.has(event.path) && !journey.tours.has(event.path)) {
			if (!journey.tours.size) journey.guide.viewed++;
			journey.tours.set(event.path, at);
		}
	}
	for (const sale of sales) {
		if (!sale.session || !['confirmed', 'completed', 'no_show'].includes(sale.status)) continue;
		const journey = sessions.get(sale.session);
		if (!journey?.guide || journey.booked) continue;
		const viewed = journey.tours.get(sale.tour);
		const created = Date.parse(sale.created);
		if (viewed && created >= viewed && created <= now) {
			journey.booked = true;
			journey.guide.converted++;
		}
	}
	return [...rows.values()].sort((a, b) => b.sessions - a.sessions || b.converted - a.converted);
}
