import { track } from '@vercel/analytics';

const destinations = [
	{ base: '/samana', key: 'samana', label: 'Samaná', tours: ['3-maravillas', 'cayo-levantado-el-limon'] },
	{ base: '/fiesta-punta-cana', key: 'fiesta', label: 'Fiesta', tours: ['coco-bongo', 'imagine-cave', 'party-boat'] },
	{ base: '/isla-catalina', key: 'catalina', label: 'Catalina', tours: ['buceo', 'snorkel'] },
	{ base: '/aventura-punta-cana', key: 'aventura', label: 'Aventura', tours: ['buggies', 'buggies-bayahibe', 'buggies-predator', 'safari', 'parasailing', 'seaquarium', 'speed-boat'] },
	{ base: '/isla-saona', key: 'saona', label: 'Saona', tours: ['catamaran', 'first-class', 'privada', 'vip-4-playas'] },
	{ base: '/santo-domingo', key: 'santo', label: 'Santo Domingo', tours: ['clasica', 'vip'] },
];

function destinationFor(path: string) {
	return destinations.find(({ base }) => path === base || path.startsWith(base + '/'));
}

function tourFor(destination: typeof destinations[number], path: string) {
	return destination.tours.find((slug) => path === destination.base + '/' + slug);
}

export function trackTourConfirmation(path: string) {
	const destination = destinationFor(path);
	if (!destination) return;
	const tour = tourFor(destination, path);
	if (!tour) return;
	const checkout = `canoa:${destination.key}:checkout`;
	try {
		if (sessionStorage.getItem(checkout) !== tour) return;
		sessionStorage.removeItem(checkout);
	} catch {
		return;
	}
	track(`${destination.label} reserva confirmada`, { tour });
}

export function initDestinationAnalytics() {
	const path = window.location.pathname;
	const destination = destinationFor(path);
	if (!destination) return;
	const { label, base, key } = destination;
	const page = tourFor(destination, path) ?? (path === base ? 'destino' : 'guia');

	document.addEventListener('click', (event) => {
		const link = event.target instanceof Element && event.target.closest('a');
		if (!link) return;
		if (link.hostname === 'wa.me') track(`${label} WhatsApp`, { page });
		if (link.origin !== location.origin) return;
		const tour = tourFor(destination, link.pathname);
		if (tour && link.pathname !== path) track(`${label} elegir excursion`, { page, tour });
		if (link.pathname === base && link.hash === '#comparar') track(`${label} ver comparativa`, { page });
	});

	const prefix = key === 'saona' || key === 'santo' ? key : 'trip';
	const comparison = document.querySelector(`[data-${prefix}-comparison]`);
	const control = (field: string) => comparison?.querySelector<HTMLSelectElement>(`[data-${prefix}-${field}]`);
	const zone = control('zone');
	const adults = control('adults');
	const day = control('day');
	const children = control('children');
	if (zone && adults) {
		comparison?.addEventListener('change', () => {
			track(`${label} calcular precio`, {
				zone: zone.value,
				adults: Number(adults.value),
				...(day && { day: day.value }),
				...(children && { children: Number(children.value) }),
			});
		});
	}

	const form = document.querySelector('[data-booking-form]');
	if (!form || !destination.tours.includes(page)) return;
	form.addEventListener('booking:date', () => track(`${label} inicio reserva`, { page }), { once: true });
	form.addEventListener('booking:payment', () => {
		track(`${label} paso de pago`, { page });
		try {
			sessionStorage.setItem(`canoa:${key}:checkout`, page);
		} catch {
			return;
		}
	}, { once: true });
}
