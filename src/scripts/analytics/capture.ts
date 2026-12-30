import type { Metric } from 'web-vitals';
import type { AnalyticsBatch, AnalyticsEvent, EventName } from '../../lib/analytics/events';
import { currentSession, visit } from './session';

const comparison = '[data-trip-comparison],[data-saona-comparison],[data-santo-comparison],[data-catalog-comparison],[data-island-comparison]';

type Extras = Pick<AnalyticsEvent, 'reason' | 'metric' | 'value' | 'tour'> & { id?: string };

let reportVital: ((metric: Metric) => void) | undefined;
let observing = false;

async function watchVitals() {
	if (observing) return;
	const { onLCP, onINP, onCLS, onFCP, onTTFB } = await import('web-vitals');
	if (observing || !reportVital) return;
	observing = true;
	const report = (metric: Metric) => reportVital?.(metric);
	onLCP(report);
	onINP(report);
	onCLS(report);
	onFCP(report);
	onTTFB(report);
}

async function submit(batch: AnalyticsBatch, signal: AbortSignal, allowed: () => boolean) {
	const body = JSON.stringify(batch);
	for (let attempt = 0; attempt < 2; attempt++) {
		if (signal.aborted || !allowed()) return;
		try {
			const response = await fetch('/api/analytics', {
				method: 'POST',
				body,
				headers: { 'Content-Type': 'application/json', 'X-Canoa-Analytics': '1' },
				referrerPolicy: 'origin',
				credentials: 'same-origin',
				keepalive: true,
				redirect: 'error',
				signal,
			});
			if (response.status < 500) return;
		} catch {}
		if (!attempt && !signal.aborted) await new Promise((resolve) => setTimeout(resolve, 750));
	}
}

export function startCapture(tours: string, allowed: () => boolean) {
	const path = location.pathname;
	const links = new Set(tours.split(' '));
	const tour = links.has(path) ? path : undefined;
	const abort = new AbortController();
	const { signal } = abort;
	let observer: IntersectionObserver | undefined;
	let batch: AnalyticsBatch | undefined;
	let timeout: number | undefined;
	let viewed: string | undefined;
	let interaction = 0;

	function flush() {
		clearTimeout(timeout);
		timeout = undefined;
		if (batch) void submit(batch, signal, allowed);
		batch = undefined;
	}

	function track(name: EventName, extras: Extras = {}) {
		if (signal.aborted || !allowed()) return;
		try {
			const session = name === 'web_vital' ? currentSession() : visit(!viewed);
			if (!session || (name === 'web_vital' && session.id !== viewed)) return;
			if (batch && batch.session !== session.id) flush();
			batch ??= { session: session.id, events: [] };
			const at = new Date().toISOString();
			if (viewed !== session.id) {
				viewed = session.id;
				batch.events.push({ id: crypto.randomUUID(), name: 'page_view', path, tour, at, ...session.entry, campaign: session.utm?.campaign });
			}
			if (name !== 'page_view') {
				batch.events.push({ id: crypto.randomUUID(), name, path, tour, at, ...session.entry, ...extras });
			}
			if (!batch.events.length) return;
			if (batch.events.length >= 8 || name === 'details_step' || name === 'details_completed' || name === 'payment_submitted' || document.visibilityState === 'hidden') flush();
			else timeout ??= window.setTimeout(flush, 800);
		} catch {}
	}

	function visible() {
		if (document.visibilityState !== 'visible') {
			flush();
			return;
		}
		if (viewed || !allowed()) return;
		track('page_view');
		if (!viewed) return;
		const identifiers = new Map<string, string>();
		reportVital = ({ id, name, value }) => {
			if (!Number.isFinite(value) || value < 0 || value > 3600000 || !allowed() || signal.aborted) return;
			const key = identifiers.get(id) ?? crypto.randomUUID();
			identifiers.set(id, key);
			track('web_vital', { id: key, metric: name, value });
		};
		void watchVitals().catch(() => undefined);
		const container = document.querySelector(comparison);
		if (container && typeof IntersectionObserver !== 'undefined') {
			observer = new IntersectionObserver(([entry]) => {
				if (!entry?.isIntersecting || document.visibilityState !== 'visible') return;
				track('comparison_view');
				observer?.disconnect();
			});
			observer.observe(container);
		}
	}

	function filterChanged() {
		if (Date.now() - interaction < 500) return;
		interaction = Date.now();
		track('comparison_used');
	}

	document.addEventListener('change', ({ target }) => {
		if (target instanceof Element && target.closest(comparison + ',[data-catalog-filter],#catalog-zone')) filterChanged();
	}, { signal });
	document.addEventListener('click', ({ target }) => {
		if (!(target instanceof Element)) return;
		if (target.closest('[data-sort],[data-comparison-reset],[data-comparison-toggle]')) filterChanged();
		const link = target.closest('a');
		if (!link) return;
		if (link.hostname === 'wa.me') track('whatsapp_click');
		if (link.origin === location.origin && links.has(link.pathname) && link.pathname !== path) {
			track('tour_selected', { tour: link.pathname, reason: link.closest(comparison) ? 'comparison' : 'link' });
		}
	}, { signal });

	document.addEventListener('visibilitychange', visible, { signal });
	window.addEventListener('pagehide', flush, { signal });
	visible();

	return {
		track,
		attribution() {
			if (!viewed || !allowed()) return {};
			const session = currentSession();
			if (session?.id !== viewed) return {};
			flush();
			return { analyticsSession: session.id, utm: session.utm };
		},
		stop() {
			abort.abort();
			clearTimeout(timeout);
			batch = undefined;
			reportVital = undefined;
			observer?.disconnect();
		},
	};
}
