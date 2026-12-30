import { aggregate, devices, failures, netSummary, periodFor, type Dataset, type ReportOptions, type Summary } from './aggregate';
import { attribution, countryOptions } from './aggregate-attribution';
import type { AnalyticsReport, Device, Ranking, Sales } from './report';
import { channels, type Channel } from './sources';

type Dimensions = {
	day: string;
	channel: Channel | null;
	source: string | null;
	campaign: string | null;
	entry: string | null;
	device: Device | null;
	country: string | null;
	tour: string | null;
};
type Visits = Dimensions & {
	kind: 'session' | 'tour' | 'destination';
	sessions: number;
	viewed: number;
	views: number;
	whatsapp: number;
	comparisons: number;
	selected: number;
	dates: number;
	details: number;
	completed: number;
	payment: number;
	ready: number;
	finished: number;
	converted: number;
	errors: Record<string, number>;
};
type Revenue = Dimensions & {
	kind: 'sale';
	currency: string;
	bookings: number;
	total: number;
	paid: number;
	balance: number;
	refunded: number;
	pending: number;
};
export type History = {
	rows: (Visits | Revenue)[];
	health: Dataset['health'];
	testSummary?: Summary;
};

const sum = <Key extends string>(rows: Record<Key, number>[], field: Key) => rows.reduce((v, r) => v + r[field], 0);
const amount = (sales: Revenue[], field: 'total' | 'balance' | 'paid' | 'refunded') =>
	sales.reduce((v, r) => v + Math.round(100 * r[field]), 0) / 100;

function currencyTotals(rows: Revenue[], summary: Summary | null): Sales[] {
	const currencies = new Set(rows.map((s) => s.currency));
	if (!currencies.size) currencies.add('USD');
	return [...currencies].sort().map((currency) => {
		const sales = rows.filter((s) => s.currency === currency);
		const tagged = sales.filter((s) => s.channel);
		const bookings = sum(sales, 'bookings');
		const linked = sum(tagged, 'bookings');
		const total = amount(sales, 'total');
		const balance = amount(sales, 'balance');
		const paid = amount(sales, 'paid');
		const refunded = amount(sales, 'refunded');
		const same = (a: number, b: number) => Math.round(a * 100) === Math.round(b * 100);
		const reconciled = currencies.size === 1 && summary ? bookings === summary.bookings_sold &&
			same(total, summary.gross_sales) && same(balance, summary.balance_to_collect) &&
			same(paid, summary.deposits_collected) && same(refunded, summary.refunds) : null;
		return { currency, attributedTotal: amount(tagged, 'total'), total, bookings, linked, unattributed: bookings - linked, paid, refunded, balance, reconciled };
	});
}

function ranked(rows: Visits[], key: (r: Visits) => string | null): Ranking {
	const counts = new Map<string, number>();
	for (const r of rows) {
		const label = key(r);
		if (label && r.sessions) counts.set(label, r.sessions + (counts.get(label) ?? 0));
	}
	return [...counts].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export function aggregateHistory(data: History, options: ReportOptions): AnalyticsReport {
	const { params, tours } = options;
	const { from, to } = periodFor(params, options.now);
	const base = aggregate({ events: [], sales: [], health: data.health }, { ...options, summary: null, tours: new Map() });
	const rows = data.rows.filter((r) => r.day >= from && r.day <= to);
	const visits = rows.filter((r): r is Visits => r.kind !== 'sale');
	const revenue = rows.filter((r): r is Revenue => r.kind === 'sale');
	const catalog = new Map(tours);
	for (const row of rows) {
		if (row.kind !== 'destination' && row.tour && !catalog.has(row.tour)) catalog.set(row.tour, row.tour);
	}
	const candidate = params.get('scope') || '';
	const scope = /^\/[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(candidate) ? candidate : '';
	const single = scope.split('/').length === 3;
	const kind = !scope ? 'session' : single ? 'tour' : 'destination';
	const device = Object.keys(devices).find((key) => params.get('device') === key) || '';
	const channel = Object.keys(channels).find((key) => params.get('channel') === key) || '';
	const country = params.get('country')?.match(/^[A-Z]{2}$/)?.[0] || '';
	const filters = { scope, device, channel, country };
	const matches = (r: Dimensions) => (!device || device === r.device) && (!channel || channel === r.channel);
	const product = (r: Dimensions) => !scope || (single ? r.tour === scope : r.tour?.startsWith(scope + '/'));
	const candidates = visits.filter((r) => r.kind === kind && (!scope || scope === r.tour) && matches(r));
	const countries = countryOptions(candidates);
	const countryNames = new Map(countries.map((row) => [row.code, row.name]));
	const allowed = (r: Dimensions) => !country || (countryNames.has(country) && country === r.country);
	const segment = candidates.filter(allowed);
	const excursions = visits.filter((r) => r.kind === 'tour' && product(r) && matches(r) && allowed(r));
	const sales = revenue.filter((r) => product(r) && matches(r) && allowed(r));
	const summary = netSummary(options.summary, data.testSummary);
	const reference = currencyTotals(revenue, summary);
	const totals = currencyTotals(sales, null);
	for (const currency of totals) currency.reconciled = reference.length === 1 ? reference[0].reconciled : null;
	const salesTotal = totals.length === 1 ? totals[0] : null;
	const byDay = new Map(base.daily.map((row) => [row.date, row]));
	for (const row of segment) {
		const point = byDay.get(row.day);
		if (!point) continue;
		point.views += row.views;
		point.sessions += row.sessions;
	}
	const stages = ['sessions', 'dates', 'details', 'completed', 'payment', 'ready', 'finished'] as const;
	const funnel = base.funnel.map(({ label }, i) => ({ label, value: sum(excursions, stages[i]) }));
	const errors = [...failures].map(([key, label]) => ({
		label, value: segment.reduce((total, row) => total + (row.errors?.[key] ?? 0), 0),
	})).filter(({ value }) => value > 0).sort((a, b) => b.value - a.value);
	const guideEntries = [...(options.guides ?? [])].map(([path, label]) => {
		const sessions = segment.filter((r) => r.entry === path);
		const purchases = sales.filter((r) => r.channel && r.entry === path);
		return {
			path, label, sessions: sum(sessions, 'sessions'), viewed: sum(sessions, 'viewed'),
			payment: sum(sessions, 'payment'), converted: sum(sessions, 'converted'), bookings: sum(purchases, 'bookings'),
			total: salesTotal ? amount(purchases, 'total') : 0, paid: salesTotal ? amount(purchases, 'paid') : 0,
			refunded: salesTotal ? amount(purchases, 'refunded') : 0,
		};
	}).sort((a, b) => b.sessions - a.sessions || b.bookings - a.bookings || a.label.localeCompare(b.label, 'es'));
	const tourStats = [...catalog].filter(([path]) => !scope || path === scope || path.startsWith(scope + '/')).map(([path, label]) => {
		const rows = excursions.filter((r) => r.tour === path);
		const purchases = sales.filter((r) => r.tour === path);
		return {
			path, label, sessions: sum(rows, 'sessions'), selected: sum(rows, 'selected'), dates: sum(rows, 'dates'),
			whatsapp: sum(rows, 'whatsapp'), converted: sum(rows, 'converted'), bookings: sum(purchases, 'bookings'),
			total: salesTotal ? amount(purchases, 'total') : 0,
		};
	}).sort((a, b) => b.sessions - a.sessions || b.bookings - a.bookings);
	return {
		...base, guideEntries, historical: true, filters, catalog: [...catalog], countryOptions: countries, previous: null,
		...attribution(segment, salesTotal ? sales : sales.map((r) => ({ ...r, total: 0 }))),
		views: sum(segment, 'views'), sessions: sum(segment, 'sessions'), viewedTours: sum(segment, 'viewed'), converted: sum(segment, 'converted'),
		whatsapp: sum(segment, 'whatsapp'), comparisons: sum(segment, 'comparisons'),
		pending: sum(sales, 'pending'), sales: salesTotal, salesByCurrency: totals,
		funnel, errors, tours: tourStats, directEntries: sum(excursions.filter((r) => r.entry === r.tour), 'sessions'),
		devices: ranked(segment, (r) => r.device && devices[r.device]),
		entries: ranked(segment, (r) => r.entry), campaigns: ranked(segment, (r) => r.campaign),
		referrers: ranked(segment, (r) => r.source || 'Sin referencia'),
		countries: ranked(segment, (r) => countryNames.get(r.country || '') ?? 'Otros'),
	};
}
