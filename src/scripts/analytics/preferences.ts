import type { Campaign, EventReason } from '../../lib/analytics/events';
import type { startCapture } from './capture';

type Choice = 'allow' | 'deny';
type BookingStep = 'date_selected' | 'details_step' | 'payment_step' | 'payment_ready' | 'checkout_error';

const preferenceKey = 'canoa:analytics-choice-v1';
const excludedKey = 'canoa:exclude-analytics';
const sessionKey = 'canoa:metrics-session';
const lifetime = 180 * 24 * 60 * 60 * 1000;

let active: ReturnType<typeof startCapture> | undefined;

export function preference() {
	try {
		const value = JSON.parse(localStorage.getItem(preferenceKey) ?? 'null');
		if (value?.until > Date.now() && (value.choice === 'allow' || value.choice === 'deny')) return value.choice as Choice;
	} catch {}
	return null;
}

function excluded() {
	try {
		return localStorage.getItem(excludedKey) === '1';
	} catch {
		return true;
	}
}

function clearSession() {
	try {
		sessionStorage.removeItem(sessionKey);
		sessionStorage.removeItem('canoa:utm');
	} catch {}
}

export function savePreference(choice: Choice) {
	if (choice === 'deny') clearSession();
	try {
		localStorage.setItem(preferenceKey, JSON.stringify({ choice, until: Date.now() + lifetime }));
	} catch {
		try {
			localStorage.removeItem(preferenceKey);
		} catch {}
	}
}

export function bookingAttribution(): { analyticsSession?: string; utm?: Campaign } {
	try {
		return active?.attribution() ?? {};
	} catch {
		return {};
	}
}

export function bookingStep(name: BookingStep, reason?: EventReason) {
	try {
		active?.track(name, { reason });
	} catch {}
}

export function initPreferences() {
	const notice = document.querySelector<HTMLElement>('[data-cookie-notice]');
	const settings = document.querySelector<HTMLButtonElement>('[data-analytics-settings]');
	if (!notice || !settings) return;
	const tours = notice.dataset.publicTours;
	const eligible = !!tours && location.hostname === 'canoa.tours';
	const enabled = () => eligible && !excluded() && preference() === 'allow';
	let generation = 0;

	function sync() {
		const ticket = ++generation;
		const choice = preference();
		const allowed = choice === 'allow' && !excluded();
		if (!allowed) {
			active?.stop();
			active = undefined;
			clearSession();
		}
		notice!.hidden = !eligible || !!choice || excluded();
		if (eligible && allowed && !active) {
			void import('./capture').then(({ startCapture }) => {
				if (ticket === generation && enabled()) active = startCapture(tours!, enabled);
			}).catch(() => undefined);
		}
	}

	try {
		localStorage.removeItem('canoa:cookie-notice');
		sessionStorage.removeItem('canoa:utm');
		for (const key of ['saona', 'samana', 'fiesta', 'catalina', 'aventura', 'santo']) {
			sessionStorage.removeItem(`canoa:${key}:checkout`);
		}
	} catch {}

	settings.hidden = false;
	settings.addEventListener('click', () => {
		notice.setAttribute('data-opened', '');
		notice.hidden = false;
		notice.querySelector<HTMLButtonElement>('[data-analytics-choice]')?.focus({ preventScroll: true });
	});
	for (const button of notice.querySelectorAll<HTMLButtonElement>('[data-analytics-choice]')) {
		button.addEventListener('click', () => {
			savePreference(button.dataset.analyticsChoice === 'allow' ? 'allow' : 'deny');
			sync();
			notice.hidden = true;
			if (notice.hasAttribute('data-opened')) settings.focus({ preventScroll: true });
			notice.removeAttribute('data-opened');
		});
	}

	window.addEventListener('storage', (event) => {
		if (!event.key || event.key === preferenceKey || event.key === excludedKey) sync();
	});
	window.addEventListener('pageshow', (event) => {
		if (event.persisted) sync();
	});
	sync();
}
