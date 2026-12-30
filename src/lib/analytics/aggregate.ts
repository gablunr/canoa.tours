import { attribution, countryOptions } from './aggregate-attribution';
import { vitalNames, type EventName, type VitalName } from './events';
import type { AnalyticsReport, Device, Ranking } from './report';
import type { Channel } from './sources';
import type { DashboardSummary } from '../manage/stats';

export interface Observation {
	session: string;
	at: string;
	name: EventName;
	path: string;
	tour?: string;
	device: Device;
	country?: string;
	referrer?: string;
	channel: Channel;
	source?: string;
	campaign?: string;
	metric?: VitalName;
	value?: number;
	reason?: string;
}

export interface Sale {
	session?: string;
	tour: string;
	channel?: Channel;
	entry?: string;
	source?: string;
	campaign?: string;
	created: string;
	confirmed: string | null;
	status: string;
	currency: string;
	total: number;
	balance: number;
}

export type ReportMode = 'traffic' | 'vitals' | 'live' | 'history';
export type Dataset = {
	testSummary?: Summary;
	vitalGroups?: { path: string; device: Device; metric: VitalName; samples: number[]; last: string }[];
	events: Observation[];
	sales: Sale[];
	payments?: { currency: string; paid: number; refunded: number }[];
	health: Pick<AnalyticsReport, 'first' | 'last' | 'aggregated' | 'checked' | 'bytes'> & { previous?: AnalyticsReport['previous'] };
};

const dayMs = 86400000;
const day = (ms: number) => new Date(ms - 4 * 3600000).toISOString().slice(0, 10);
export const devices: Record<Device, string> = { mobile: 'Móvil', desktop: 'Escritorio', tablet: 'Tableta' };
const countryNames = new Intl.DisplayNames('es', { type: 'region' });
export const failures = new Map([
	['availability', 'Disponibilidad'], ['pickup', 'Recogida'], ['quote', 'Presupuesto'],
	['booking_create', 'Crear la reserva'], ['payment_load', 'Cargar el pago'], ['payment_confirm', 'Confirmar el pago'],
]);
const steps = ['page_view', 'date_selected', 'details_step', 'details_completed', 'payment_step', 'payment_ready'] as const;
export const funnelLabels = ['Excursión vista', 'Fecha elegida', 'Formulario abierto', 'Datos completados', 'Pago abierto', 'Formulario cargado', 'Reserva confirmada'];

export function periodFor(params: URLSearchParams, now: number) {
	const today = day(now);
	const limited = ['performance', 'live'].includes(params.get('tab') ?? '');
	const requested = Number(params.get('range'));
	const preset = [7, 30, 90, 365].includes(requested) ? Math.min(requested, limited ? 30 : 365) : 7;
	const fromDate = params.get('from') ?? '';
	const toDate = params.get('to') ?? '';
	const valid = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date);
	const custom = !limited && !['seo', 'incidents'].includes(params.get('tab') ?? '') && valid(fromDate) && valid(toDate)
		&& fromDate <= toDate && fromDate >= day(now - 364 * dayMs) && toDate <= today;
	const from = custom ? fromDate : day(now - (preset - 1) * dayMs);
	const to = custom ? toDate : today;
	const start = Date.parse(from + 'T04:00:00Z');
	const days = 1 + (Date.parse(to) - Date.parse(from)) / dayMs;
	return { days, from, to, start, custom };
}

export function wantsHistory(params: URLSearchParams, now: number) {
	const period = periodFor(params, now);
	return period.days > 30 || period.custom || ['scope', 'channel', 'device', 'country'].some((key) => params.get(key));
}

export function netSummary(summary: Summary | null, tests?: Summary): Summary | null {
	if (!summary || !tests) return summary;
	return {
		bookings_sold: summary.bookings_sold - tests.bookings_sold,
		gross_sales: summary.gross_sales - tests.gross_sales,
		balance_to_collect: summary.balance_to_collect - tests.balance_to_collect,
		deposits_collected: summary.deposits_collected - tests.deposits_collected,
		refunds: summary.refunds - tests.refunds,
	};
}

function rank(values: string[], groupSmall = false): Ranking {
	const counts = new Map<string, number>();
	for (const label of values) counts.set(label, 1 + (counts.get(label) ?? 0));
	let others = 0;
	const rows: Ranking = [];
	for (const [label, value] of counts) {
		if (groupSmall && value < 3) others += value;
		else rows.push({ label, value });
	}
	if (others) rows.push({ label: 'Otros', value: others });
	return rows.sort((a, b) => b.value - a.value);
}

const total = (list: Sale[], key: 'total' | 'balance') =>
	list.reduce((sum, sale) => sum + Math.round(100 * sale[key]), 0) / 100;

export function percentile75(values: number[]) {
	if (!values.length) return null;
	values.sort((a, b) => a - b);
	return values[Math.ceil(values.length * 0.75) - 1];
}

export type Summary = Pick<DashboardSummary, 'bookings_sold' | 'gross_sales' | 'balance_to_collect' | 'deposits_collected' | 'refunds'>;
export type ReportOptions = {
	now: number;
	params: URLSearchParams;
	tours: Map<string, string>;
	guides?: Map<string, string>;
	summary: Summary | null;
	status: AnalyticsReport['status'];
	diagnostics: { rejected: number; failures: number };
};

export function aggregate(data: Dataset, options: ReportOptions): AnalyticsReport {
	const { now, params, tours } = options;
	const summary = netSummary(options.summary, data.testSummary);
	const { days, from, to, start, custom } = periodFor(params, now);
	const inPeriod = (at: string) => Date.parse(at) >= start && Date.parse(at) <= now && Date.parse(at) < start + days * dayMs;
	const events = data.events.filter((e) => Date.parse(e.at) <= now).sort((a, b) =>
		Date.parse(a.at) - Date.parse(b.at) || Number(b.name === 'page_view') - Number(a.name === 'page_view'));
	const current = events.filter((e) => inPeriod(e.at));
	const first = new Map<string, Observation>();
	const active = new Map<string, Observation>();
	for (const event of events) {
		if (!first.has(event.session)) first.set(event.session, event);
		if (Date.parse(event.at) >= now - 300000) active.set(event.session, event);
	}
	const entries = [...first.values()].filter((e) => inPeriod(e.at));
	const recent = [...active.values()];
	const views = current.filter((e) => e.name === 'page_view');
	const sessionsFor = (name: EventName) => new Set(current.filter((e) => e.name === name).map((e) => e.session)).size;
	const daily = Array.from({ length: days }, (_, i) => {
		const date = day(start + i * dayMs);
		return {
			date,
			views: views.filter((e) => day(Date.parse(e.at)) === date).length,
			sessions: entries.filter((e) => day(Date.parse(e.at)) === date).length,
		};
	}).filter((point) => data.health.first && point.date >= day(Date.parse(data.health.first)));

	const cohort = new Set(entries.map((e) => e.session));
	const journeys = current.filter((e) => cohort.has(e.session));
	const later = new Map<string, string>();
	for (const e of journeys) {
		if (e.campaign && !first.get(e.session)?.campaign && !later.has(e.session)) later.set(e.session, e.campaign);
	}
	const confirmed = data.sales.filter((s) => ['confirmed', 'completed', 'no_show'].includes(s.status));
	const sold = confirmed.filter((s) => inPeriod(s.created));
	const receipts = new Map(data.payments?.map((row) => [row.currency, row]));
	const currencies = new Set([...sold.map((s) => s.currency), ...receipts.keys()]);
	if (!currencies.size) currencies.add('USD');
	const cents = (value: number) => Math.round(value * 100);
	const salesByCurrency = [...currencies].sort().map((currency) => {
		const rows = sold.filter((s) => s.currency === currency);
		const linked = rows.filter((s) => s.session).length;
		const reference = currencies.size === 1 ? summary : null;
		const gross = total(rows, 'total');
		const paid = receipts.get(currency)?.paid ?? 0;
		const refunded = receipts.get(currency)?.refunded ?? 0;
		const balance = total(rows.filter((s) => s.status === 'confirmed'), 'balance');
		const reconciled = reference ? reference.bookings_sold === rows.length &&
			cents(reference.gross_sales) === cents(gross) && cents(reference.deposits_collected) === cents(paid) &&
			cents(reference.refunds) === cents(refunded) && cents(reference.balance_to_collect) === cents(balance) : null;
		return {
			currency, attributedTotal: total(rows.filter((s) => s.session), 'total'), bookings: rows.length, linked, unattributed: rows.length - linked, total: gross,
			paid, refunded, balance, reconciled,
		};
	});
	const sales = currencies.size === 1 ? salesByCurrency[0] : null;
	let directEntries = 0;
	let skippedSteps = 0;
	const funnel = funnelLabels.map((label) => ({ label, value: 0 }));
	const conversions = new Set<string>();
	const viewedTours = new Set<string>();
	const tourStats = Array.from(tours, ([path, label]) => {
		const reached = new Map<string, number>();
		const selected = new Set<string>();
		const whatsapp = new Set<string>();
		const skipped = new Set<string>();
		for (const event of journeys) {
			if (event.tour !== path && event.path !== path) continue;
			if (event.name === 'tour_selected') selected.add(event.session);
			if (event.name === 'whatsapp_click') whatsapp.add(event.session);
			const stage = reached.get(event.session) ?? 0;
			if (event.path === path && event.name === steps[stage]) {
				if (!stage) viewedTours.add(event.session);
				if (!stage && first.get(event.session)?.path === path) directEntries++;
				reached.set(event.session, stage + 1);
				funnel[stage].value++;
			} else if (event.path === path && stage && steps.some((name, i) => i > stage && event.name === name)) {
				skipped.add(event.session);
			}
		}
		const converted = new Set<string>();
		for (const sale of confirmed) {
			if (!sale.session || sale.tour !== path || !reached.has(sale.session) || converted.has(sale.session)) continue;
			if (reached.get(sale.session) === steps.length) funnel[steps.length].value++;
			else skipped.add(sale.session);
			converted.add(sale.session);
			conversions.add(sale.session);
		}
		skippedSteps += skipped.size;
		const bookings = sold.filter((s) => s.tour === path);
		return {
			path, label, sessions: reached.size, selected: selected.size,
			dates: [...reached.values()].filter((n) => n >= 2).length,
			whatsapp: whatsapp.size, converted: converted.size,
			bookings: bookings.length, total: sales ? total(bookings, 'total') : 0,
		};
	}).sort((a, b) => b.sessions - a.sessions || b.bookings - a.bookings);

	const attributed = attribution(
		entries.map((event) => ({ ...event, entry: event.path, source: event.source || event.referrer, sessions: 1 })),
		sold.map((sale) => {
			const entry = sale.session ? first.get(sale.session) : undefined;
			return {
				channel: entry?.channel ?? sale.channel, entry: entry?.path ?? sale.entry,
				campaign: entry?.campaign ?? sale.campaign, source: entry?.source || entry?.referrer || sale.source,
				bookings: 1, total: sales ? sale.total : 0,
			};
		}),
	);
	const groups = data.vitalGroups ?? [];
	const paths = [...new Set([...current.map((e) => e.path), ...groups.map((g) => g.path)])].sort();
	const path = paths.find((p) => p === params.get('path')) ?? '';
	const categories = Object.keys(devices) as Device[];
	const device = categories.find((d) => d === params.get('device')) ?? '';
	const readings = current.filter((e) => e.name === 'web_vital' && (!path || e.path === path) && (!device || e.device === device));
	const applicable = groups.filter((g) => (!path || g.path === path) && (!device || g.device === device));
	const lastVital = applicable.reduce<string | null>((last, g) =>
		!last || Date.parse(g.last) > Date.parse(last) ? g.last : last, readings.at(-1)?.at ?? null);
	const vitals = categories.filter((d) => !device || d === device).map((d) => ({
		device: d,
		samples: vitalNames.map((name) => {
			const values = readings.flatMap((e) => e.device === d && e.metric === name && e.value !== undefined ? [e.value] : []);
			const samples = values.concat(applicable.flatMap((g) => g.device === d && g.metric === name ? g.samples : []));
			return { name, count: samples.length, value: percentile75(samples) };
		}),
	}));
	return {
		status: options.status, days, from, to, custom, historical: false,
		filters: { scope: '', channel: '', device: '', country: '' },
		countryOptions: countryOptions(entries.map((e) => ({ country: e.country, sessions: 1 }))),
		catalog: [...tours], guideEntries: [],
		...data.health, previous: data.health.previous ?? null, ...options.diagnostics,
		views: views.length, sessions: entries.length, viewedTours: viewedTours.size, converted: conversions.size, daily,
		whatsapp: sessionsFor('whatsapp_click'), comparisons: sessionsFor('comparison_used'),
		pages: rank(views.map((e) => e.path)),
		devices: rank(entries.map((e) => devices[e.device])),
		countries: rank(entries.map((e) => e.country ? countryNames.of(e.country) ?? e.country : 'Desconocido'), true),
		referrers: rank(entries.map((e) => e.referrer || 'Sin referencia')),
		entries: rank(entries.map((e) => e.path)),
		campaigns: rank(entries.flatMap((e) => e.campaign ? [e.campaign] : [])),
		laterCampaigns: rank([...later.values()]),
		active: recent.length, activePages: rank(recent.map((e) => e.path)), activeDevices: rank(recent.map((e) => devices[e.device])),
		tours: tourStats, ...attributed,
		sales, salesByCurrency, funnel, directEntries, skippedSteps, pending: data.sales.filter((s) => s.status === 'pending_payment' && inPeriod(s.created)).length,
		errors: rank(current.filter((e) => e.name === 'checkout_error').map((e) => failures.get(e.reason ?? '') ?? 'Otro error')),
		paths, device, path, vitals, lastVital,
	};
}
