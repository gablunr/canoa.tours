import { track } from '@vercel/analytics';

const base = '/isla-saona';
const tourPath = /^\/isla-saona\/(catamaran|first-class|privada|vip-4-playas)$/;

export function trackSaonaConfirmation(path: string) {
	const tour = tourPath.exec(path)?.[1];
	if (!tour) return;
	try {
		if (sessionStorage.getItem('canoa:saona:checkout') !== tour) return;
		sessionStorage.removeItem('canoa:saona:checkout');
	} catch {
		return;
	}
	track('Saona reserva confirmada', { tour });
}

export function initSaonaAnalytics() {
	const path = window.location.pathname;
	if (path !== base && !path.startsWith(base + '/')) return;
	const page = tourPath.exec(path)?.[1] ?? (path === base ? 'destino' : 'guia');

	document.addEventListener('click', (event) => {
		const link = event.target instanceof Element && event.target.closest('a');
		if (!link) return;
		if (link.hostname === 'wa.me') track('Saona WhatsApp', { page });
		if (link.origin !== location.origin) return;
		const tour = tourPath.exec(link.pathname)?.[1];
		if (tour && link.pathname !== path) track('Saona elegir excursion', { page, tour });
		if (link.pathname === base && link.hash === '#comparar') track('Saona ver comparativa', { page });
	});

	const comparison = document.querySelector('[data-saona-comparison]');
	const zone = comparison?.querySelector<HTMLSelectElement>('[data-saona-zone]');
	const adults = comparison?.querySelector<HTMLSelectElement>('[data-saona-adults]');
	if (zone && adults) {
		const report = () => track('Saona calcular precio', { zone: zone.value, adults: Number(adults.value) });
		zone.addEventListener('change', report);
		adults.addEventListener('change', report);
	}

	const form = document.querySelector('[data-booking-form]');
	if (!form) return;
	form.addEventListener('booking:date', () => track('Saona inicio reserva', { page }), { once: true });
	form.addEventListener('booking:payment', () => {
		track('Saona paso de pago', { page });
		try {
			sessionStorage.setItem('canoa:saona:checkout', page);
		} catch {
			return;
		}
	}, { once: true });
}
