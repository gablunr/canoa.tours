export type SearchMetrics = { clicks: number; impressions: number; position: number };
export type SearchData = {
	from: string;
	to: string;
	dates: (SearchMetrics & { date: string })[];
	pages: (SearchMetrics & { path: string })[];
	queries: (SearchMetrics & { term: string })[];
};

export function summarizeSearch(rows: SearchMetrics[]) {
	const impressions = rows.reduce((sum, item) => sum + item.impressions, 0);
	const clicks = rows.reduce((sum, item) => sum + item.clicks, 0);
	const weight = rows.reduce((sum, item) => sum + item.impressions * item.position, 0);
	return { impressions, clicks, position: impressions ? weight / impressions : null };
}

export function searchPoints(data: SearchData) {
	const rows = new Map(data.dates.map(r => [r.date, r.clicks]));
	const points = [];
	const start = Date.parse(data.from);
	const end = Date.parse(data.to);
	const day = 86400000;
	const interval = end - start >= 90 * day ? 30 : end - start >= 31 * day ? 7 : 1;
	for (let ms = start; ms <= end; ms += interval * day) {
		let value = 0;
		const date = new Date(ms).toISOString().slice(0, 10);
		const last = Math.min(end, ms + (interval - 1) * day);
		for (let i = ms; i <= last; i += day) value += rows.get(new Date(i).toISOString().slice(0, 10)) ?? 0;
		points.push({ date, value, until: new Date(last).toISOString().slice(0, 10) });
	}
	return points;
}
