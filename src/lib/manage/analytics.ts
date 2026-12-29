import { canOpenSection } from '../../data/manage/sections';
import { supabaseAdmin } from '../supabase/admin';
import { aggregate, periodFor, type Dataset, type ReportMode } from '../analytics/aggregate';
import { enabled, analyticsCatalog } from '../analytics/runtime';
import { diagnostics } from '../analytics/ingest';
import type { AnalyticsReport } from '../analytics/report';

type RequestContext = { url: URL; locals: App.Locals };
const reports = new Map<string, { expires: number; rows: Promise<Dataset> }>();

function read(from: string, to: string, mode: ReportMode): Promise<Dataset> {
	const live = mode === 'live';
	const key = live ? 'live' : mode + '/' + from + '/' + to;
	const cached = reports.get(key);
	if (cached && cached.expires > Date.now()) return cached.rows;
	const rows = (async () => {
		const { data, error } = await (live ? supabaseAdmin.rpc('analytics_recent') :
			supabaseAdmin.rpc('analytics_report', { p_from: from, p_to: to, p_mode: mode })).abortSignal(AbortSignal.timeout(6000));
		if (error || !data) throw new Error(error?.message === 'analytics_report_too_large' ? 'limit' : 'query_failed');
		return data as unknown as Dataset;
	})();
	for (const [k, item] of reports) if (item.expires <= Date.now()) reports.delete(k);
	reports.set(key, { rows, expires: Date.now() + (live ? 10000 : 60000) });
	rows.catch(() => reports.delete(key));
	return rows;
}

export async function loadAnalytics({ url, locals }: RequestContext): Promise<AnalyticsReport> {
	if (!canOpenSection(locals.staffRole, 'analytics')) throw new Error('forbidden');
	const params = url.searchParams;
	const now = Date.now();
	const { from, to } = periodFor(params, now);
	const tab = params.get('tab');
	const mode = tab === 'live' ? 'live' : tab === 'performance' ? 'vitals' : 'traffic';
	const options = { now, params, diagnostics };
	try {
		const trading = mode === 'traffic';
		const [data, catalog, totals] = await Promise.all([
			read(from, to, mode),
			trading ? analyticsCatalog() : null,
			trading ? locals.supabase.rpc('admin_summary', { p_from: from, p_to: to }).abortSignal(AbortSignal.timeout(4500)) : null,
		]);
		const summary = totals?.data?.[0] ?? null;
		return aggregate(data, { ...options, tours: catalog?.tours ?? new Map(), summary, status: enabled ? 'ok' : 'paused' });
	} catch (error) {
		const status = error instanceof Error && error.message === 'limit' ? 'limit' : 'unavailable';
		return aggregate({ events: [], sales: [], health: { first: null, last: null, aggregated: null, bytes: 0 } },
			{ ...options, status, tours: new Map(), summary: null });
	}
}
