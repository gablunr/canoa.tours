import { preference } from './analytics/preferences';
import type { BrowserCategory } from '../lib/incidents/categories';

export function watchBrowserErrors() {
	if (location.hostname !== 'canoa.tours' || !document.querySelector('[data-cookie-notice][data-public-tours]')) return;
	const seen = new Set<BrowserCategory>();
	function report(category: BrowserCategory) {
		if (seen.has(category) || preference() !== 'allow') return;
		if (document.querySelector('[data-step-panel="2"]:not([hidden]), [data-step-panel="3"]:not([hidden])')) return;
		seen.add(category);
		void fetch('/api/incidents', {
			method: 'POST',
			credentials: 'same-origin',
			referrerPolicy: 'no-referrer',
			redirect: 'error',
			headers: { 'Content-Type': 'application/json', 'X-Canoa-Analytics': '1' },
			body: JSON.stringify({ category, path: location.pathname }),
		}).catch(() => undefined);
	}
	window.addEventListener('error', () => report('javascript'));
	window.addEventListener('unhandledrejection', () => report('promise'));
}
