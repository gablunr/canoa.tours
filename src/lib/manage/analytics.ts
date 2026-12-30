import { canOpenSection } from '../../data/manage/sections';
import { supabaseAdmin } from '../supabase/admin';
import { guideAssists } from '../analytics/guide-assists';
import { aggregateHistory, type History } from '../analytics/aggregate-history';
import { aggregate, periodFor, wantsHistory, type Dataset, type ReportMode, type ReportOptions } from '../analytics/aggregate';
import { enabled, analyticsCatalog } from '../analytics/runtime';
import { diagnostics } from '../analytics/ingest';
import type { AnalyticsReport } from '../analytics/report';

type RequestContext = { url: URL; locals: App.Locals };
const reports = new Map<string, { expires: number; rows: Promise<Dataset | History> }>();

function read(from: string, to: string, mode: ReportMode): Promise<Dataset | History> {
	const live = mode === 'live';
	const key = live ? 'live' : mode + '/' + from + '/' + to;
	const cached = reports.get(key);
	if (cached && cached.expires > Date.now()) return cached.rows;
	const rows = (async () => {
		const { data, error } = await (live ? supabaseAdmin.rpc('analytics_recent') :
			mode === 'history' ? supabaseAdmin.rpc('analytics_history', { p_from: from, p_to: to }) :
			supabaseAdmin.rpc('analytics_report', { p_from: from, p_to: to, p_mode: mode })).abortSignal(AbortSignal.timeout(6000));
		if (error || !data) throw new Error(error?.message === 'analytics_report_too_large' ? 'limit' : 'query_failed');
		return data as unknown as Dataset | History;
	})();
	for (const [k, item] of reports) if (item.expires <= Date.now()) reports.delete(k);
	if (reports.size >= 12) reports.delete(reports.keys().next().value!);
	reports.set(key, { rows, expires: Date.now() + (live ? 10000 : 60000) });
	rows.catch(() => reports.delete(key));
	return rows;
}

async function compareHistory(report: AnalyticsReport, config: ReportOptions) {
	const { params, now } = config;
	if (!report.first || (params.get('tab') || 'overview') !== 'overview' || report.days > 182) return;
	const first = new Date(Date.parse(report.first) - 14400000).toISOString().slice(0, 10);
	const dateBefore = (days: number) => new Date(Date.parse(report.from) - days * 86400000).toISOString().slice(0, 10);
	const from = dateBefore(report.days);
	const to = dateBefore(1);
	if (from < first || from < new Date(now - 14400000 - 364 * 86400000).toISOString().slice(0, 10)) return;
	const query = new URLSearchParams(params);
	query.set('from', from);
	query.set('to', to);
	const data = await read(from, to, 'history').catch(() => null);
	if (!data || !('rows' in data)) return;
	const prior = aggregateHistory(data, { ...config, params: query, summary: null });
	const country = report.filters.country;
	if (country && (!prior.countryOptions.some((c) => c.code === country) || !report.countryOptions.some((c) => c.code === country))) return;
	report.previous = { from, to, sessions: prior.sessions, views: prior.views, currentSessions: report.sessions, currentViews: report.views };
}

export async function loadAnalytics({ url, locals }: RequestContext): Promise<AnalyticsReport> {
	if (!canOpenSection(locals.staffRole, 'analytics')) throw new Error('forbidden');
	const params = url.searchParams;
	const now = Date.now();
	const { from, to } = periodFor(params, now);
	const tab = params.get('tab');
	const guideReport = tab === 'acquisition' && params.get('group') === 'guides';
	const history = wantsHistory(params, now);
	const mode = tab === 'live' ? 'live' : tab === 'performance' ? 'vitals' : guideReport || history ? 'history' : 'traffic';
	const options = { now, params, diagnostics };
	try {
		const trading = mode === 'traffic' || mode === 'history';
		const [data, catalog, totals, recent] = await Promise.all([
			read(from, to, mode),
			trading ? analyticsCatalog() : null,
			trading ? locals.supabase.rpc('admin_summary', { p_from: from, p_to: to }).abortSignal(AbortSignal.timeout(4500)) : null,
			guideReport && !history ? read(from, to, 'traffic').catch(() => null) : undefined,
		]);
		const summary = totals?.data?.[0] ?? null;
		const status: AnalyticsReport['status'] = enabled ? 'ok' : 'paused';
		const config = { ...options, guides: guideReport ? catalog?.guides : undefined, tours: catalog?.tours ?? new Map(), summary, status };
		if (!('rows' in data)) return aggregate(data, config);
		const result = aggregateHistory(data, config);
		if (recent !== undefined) result.guideAssists = recent && 'events' in recent ? guideAssists(recent, config) : null;
		await compareHistory(result, config);
		return result;
	} catch (error) {
		const status = error instanceof Error && error.message === 'limit' ? 'limit' : 'unavailable';
		return aggregate({ events: [], sales: [], health: { first: null, last: null, aggregated: null, bytes: 0 } },
			{ ...options, status, tours: new Map(), summary: null });
	}
}
