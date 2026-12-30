import type { AnalyticsReport } from '../../../lib/analytics/report';

export const sections = {
	overview: 'Resumen',
	live: 'Actividad',
	acquisition: 'Adquisición',
	tours: 'Excursiones',
	funnel: 'Embudo',
	seo: 'SEO',
	performance: 'Rendimiento',
	incidents: 'Incidencias',
} as const;

export type Section = keyof typeof sections;

export function currentSection(value: string | null): Section {
	return value && Object.hasOwn(sections, value) ? value as Section : 'overview';
}

export const dimensions = { channels: 'Canal', sources: 'Fuente', landings: 'Entrada', promotions: 'Campaña', guides: 'Guías' } as const;
export type Dimension = keyof typeof dimensions;
export function currentDimension(value: string | null): Dimension {
	return value && Object.hasOwn(dimensions, value) ? value as Dimension : 'channels';
}

type LinkOptions = Partial<Pick<AnalyticsReport, 'filters' | 'from' | 'to' | 'custom'>> & { path?: string; device?: string; group?: Dimension };

export function linkTo(section: Section, days: number, options?: LinkOptions) {
	const period = [7, 30, 90, 365].includes(days) ? days : 7;
	const query = new URLSearchParams({ tab: section, range: String(section === 'performance' ? Math.min(30, period) : period) });
	if (section === 'performance') {
		if (options?.path) query.set('path', options.path);
		const device = options?.device || options?.filters?.device;
		if (device) query.set('device', device);
	} else if (['overview', 'tours', 'acquisition', 'funnel'].includes(section)) {
		if (options?.from && options.to && options.custom) {
			query.set('from', options.from);
			query.set('to', options.to);
		}
		for (const [key, value] of Object.entries(options?.filters ?? {})) {
			if (value) query.set(key, value);
		}
		if (section === 'acquisition' && options?.group && options.group !== 'channels') query.set('group', options.group);
	}
	return '/manage/analytics?' + query;
}

const timeZone = 'America/Santo_Domingo';
const formatter = new Intl.DateTimeFormat('es', { timeZone, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const decimals = new Intl.NumberFormat('es', { maximumFractionDigits: 2 }).format;
const percentage = new Intl.NumberFormat('es', { maximumFractionDigits: 1, style: 'percent' }).format;
export const count = new Intl.NumberFormat('es').format;
export const ratio = (value: number, total: number) => total ? decimals(value / total) : '—';
export const percent = (value: number, total: number) => total ? percentage(value / total) : '—';

const growth = new Intl.NumberFormat('es', { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 1 }).format;
export function change(after: number, before: number) {
	return before ? growth((after - before) / before) : after ? '+' + count(after) : 'Sin cambios';
}

export function localTime(iso: string | null) {
	return iso && Number.isFinite(Date.parse(iso)) ? formatter.format(new Date(iso)).replace('.', '') : 'Sin registro';
}

export const vitalNames = {
	LCP: 'Carga del contenido principal',
	INP: 'Respuesta a las interacciones',
	CLS: 'Estabilidad visual',
	FCP: 'Primer contenido visible',
	TTFB: 'Respuesta inicial del servidor',
} as const;

export type Metric = keyof typeof vitalNames;
const thresholds: Partial<Record<Metric, number>> = { LCP: 2500, INP: 200, CLS: 0.1 };

export function vitalValue(metric: Metric, value: number) {
	if (metric === 'CLS') return value.toLocaleString('es', { maximumFractionDigits: 4 });
	if (metric === 'LCP' || metric === 'FCP') return (value / 1000).toLocaleString('es') + ' s';
	return count(Math.round(value)) + ' ms';
}

export function vitalStatus(metric: Metric, value: number | null, samples: number) {
	const target = thresholds[metric];
	if (!samples || value === null) return { text: 'Sin mediciones', meets: null };
	if (samples < 30) return { text: 'Muestra pequeña', meets: null };
	if (!target) return { text: 'Diagnóstico', meets: null };
	return value <= target ? { text: 'En objetivo', meets: true } : { text: 'Por encima del objetivo', meets: false };
}

export function money(value: number, currency: string) {
	return new Intl.NumberFormat('es', { style: 'currency', currency, currencyDisplay: 'code', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
}

export const panel = 'min-w-0 rounded-[1.375rem] bg-surface p-4 sm:rounded-[1.625rem] sm:p-5 lg:p-6';
export const heading = 'text-base font-semibold tracking-tight text-primary sm:text-lg';
export const note = 'text-sm leading-relaxed text-secondary';
