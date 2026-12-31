import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnalyticsBatch } from '../../lib/analytics/events';
import { startCapture } from './capture';
import { currentSession, visit } from './session';
import { bookingAttribution, initPreferences, preference, savePreference } from './preferences';

const storage = () => {
	const data = new Map<string, string>();
	return {
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => data.set(key, value),
		removeItem: (key: string) => data.delete(key),
	};
};

const path = '/isla-saona/first-class';
const allow = () => true;
const send = vi.fn<typeof fetch>();
const read = (index = 0): AnalyticsBatch => JSON.parse(String(send.mock.calls[index]?.[1]?.body));
const button = (choice?: string) => Object.assign(new EventTarget(), { dataset: { analyticsChoice: choice }, focus: vi.fn(), hidden: true });

function prepareNotice(publicPage = true) {
	const settings = button();
	const accept = button('allow');
	const reject = button('deny');
	const attributes = new Set<string>();
	const notice = {
		hidden: true,
		dataset: { publicTours: publicPage ? path : undefined },
		querySelectorAll: () => [accept, reject],
		querySelector: () => reject,
		setAttribute: attributes.add.bind(attributes),
		hasAttribute: attributes.has.bind(attributes),
		removeAttribute: attributes.delete.bind(attributes),
	};
	vi.mocked(document.querySelector).mockReturnValueOnce(notice as unknown as Element).mockReturnValueOnce(settings as unknown as Element);
	initPreferences();
	return { settings, accept, reject, notice };
}

const vital = vi.hoisted(() => ({ receive: (_metric: object) => {} }));

vi.mock('web-vitals', () => ({
	onFCP: vi.fn(), onINP: vi.fn(), onCLS: vi.fn(), onTTFB: vi.fn(), onLCP: (fn: typeof vital.receive) => { vital.receive = fn; },
}));

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(new Date('2026-12-29T16:30:00Z'));
	send.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
	vi.stubGlobal('localStorage', storage());
	vi.stubGlobal('sessionStorage', storage());
	vi.stubGlobal('fetch', send);
	vi.stubGlobal('location', new URL('https://canoa.tours' + path + '?utm_source=social&utm_term=privado&utm_medium=a%40b.com&email=privado'));
	vi.stubGlobal('document', Object.assign(new EventTarget(), {
		visibilityState: 'visible', referrer: 'https://google.es/search?q=privado', querySelector: vi.fn(),
	}));
	vi.stubGlobal('window', Object.assign(new EventTarget(), { setTimeout }));
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe('preferencias de analítica', () => {
	it('no acepta con el aviso anterior y caduca a los 180 días', () => {
		localStorage.setItem('canoa:cookie-notice', new Date().toISOString());
		expect(preference()).toBeNull();
		savePreference('allow');
		expect(preference()).toBe('allow');
		vi.setSystemTime(Date.now() + 180 * 86400000);
		expect(preference()).toBeNull();
	});

	it('rechazar borra la sesión, la campaña anterior y la posibilidad de atribuir la reserva', () => {
		visit(true);
		sessionStorage.setItem('canoa:utm', '{"source":"anterior"}');
		savePreference('deny');
		expect(currentSession()).toBeUndefined();
		expect(sessionStorage.getItem('canoa:utm')).toBeNull();
		expect(bookingAttribution()).toEqual({});
	});

	it.each(['privada', 'exclusión anterior', 'preview'])('omite la medición en %s aunque hubiera permiso', async (context) => {
		savePreference('allow');
		if (context === 'exclusión anterior') localStorage.setItem('canoa:exclude-analytics', '1');
		if (context === 'preview') vi.stubGlobal('location', new URL('https://preview.vercel.app' + path));
		prepareNotice(context !== 'privada');
		await vi.dynamicImportSettled();
		await vi.runAllTimersAsync();
		expect(send).not.toHaveBeenCalled();
		expect(currentSession()).toBeUndefined();
	});

	it('requiere una decisión y permite retirarla desde el pie o en otra pestaña', async () => {
		const { settings, accept, reject, notice } = prepareNotice();
		expect(notice.hidden).toBe(false);
		expect(currentSession()).toBeUndefined();
		expect(bookingAttribution()).toEqual({});
		accept.dispatchEvent(new Event('click'));
		await vi.dynamicImportSettled();
		expect(notice.hidden).toBe(true);
		expect(bookingAttribution().analyticsSession).toBeTruthy();
		settings.dispatchEvent(new Event('click'));
		expect(notice.hidden).toBe(false);
		expect(reject.focus).toHaveBeenCalled();
		reject.dispatchEvent(new Event('click'));
		expect(settings.focus).toHaveBeenCalled();
		expect(currentSession()).toBeUndefined();
		expect(bookingAttribution()).toEqual({});
		savePreference('allow');
		window.dispatchEvent(Object.assign(new Event('storage'), { key: 'canoa:analytics-choice-v1' }));
		await vi.dynamicImportSettled();
		expect(currentSession()).toBeDefined();
		savePreference('deny');
		window.dispatchEvent(Object.assign(new Event('storage'), { key: 'canoa:analytics-choice-v1' }));
		expect(currentSession()).toBeUndefined();
	});

	it('si se bloquea el almacenamiento, permite reservar sin adjuntar datos', () => {
		vi.stubGlobal('localStorage', undefined);
		vi.stubGlobal('sessionStorage', undefined);
		savePreference('allow');
		expect(preference()).toBeNull();
		expect(bookingAttribution()).toEqual({});
		const capture = startCapture(path, allow);
		capture.track('details_step');
		expect(capture.attribution()).toEqual({});
		expect(send).not.toHaveBeenCalled();
		capture.stop();
	});
});

describe('captura de visitas y compra', () => {
	it('conserva la fuente del asistente en eventos y reservas sin admitir otros códigos con puntos', () => {
		vi.stubGlobal('location', new URL('https://canoa.tours' + path + '?utm_source=ChatGPT.com&utm_medium=claude.ai&utm_campaign=nombre.apellido'));
		const capture = startCapture(path, allow);
		capture.track('details_step');
		expect(read().events[0].source).toBe('chatgpt');
		expect(currentSession()?.utm).toEqual({ source: 'chatgpt' });
		expect(capture.attribution()).toEqual({ analyticsSession: read().session, utm: { source: 'chatgpt' } });
		capture.stop();
	});

	it('conserva la entrada, minimiza campaña y referente y separa una pestaña nueva', () => {
		const initial = visit(true);
		expect(initial.entry).toEqual({ referrer: 'google.es', source: 'social' });
		expect(JSON.stringify(initial)).not.toContain('privado');
		vi.stubGlobal('location', new URL('https://canoa.tours/samana?utm_campaign=segunda'));
		expect(visit(true).utm).toEqual({ source: 'social' });
		expect(visit(true).id).toBe(initial.id);
		vi.stubGlobal('sessionStorage', storage());
		const other = visit(true);
		expect(other.id).not.toBe(initial.id);
		expect(other.utm).toEqual({ campaign: 'segunda' });
		vi.setSystemTime(Date.now() + 30 * 60000);
		expect(currentSession()).toBeUndefined();
		expect(visit(false).utm).toBeUndefined();
	});

	it('no atribuye al origen de entrada una campaña encontrada en la segunda página', () => {
		vi.stubGlobal('location', new URL('https://canoa.tours'));
		visit(true);
		vi.stubGlobal('location', new URL('https://canoa.tours/samana?utm_campaign=nueva'));
		const second = visit(true);
		expect(second.entry).toEqual({ referrer: 'google.es' });
		expect(second.utm).toEqual({ campaign: 'nueva' });
	});

	it('agrupa por sesión y envía el avance al paso de datos antes de crear la reserva', () => {
		const capture = startCapture(path, allow);
		document.dispatchEvent(new Event('visibilitychange'));
		capture.track('date_selected');
		expect(send).not.toHaveBeenCalled();
		capture.track('details_step');
		expect(send).toHaveBeenCalledTimes(1);
		expect(read().events.map((event) => event.name)).toEqual(['page_view', 'date_selected', 'details_step']);
		expect(read().events.every((event) => event.path === path && event.tour === path && event.referrer === 'google.es')).toBe(true);
		expect(JSON.stringify(read())).not.toContain('privado');
		expect(capture.attribution()).toEqual({ analyticsSession: read().session, utm: { source: 'social' } });
		capture.stop();
	});

	it('espera a que la pestaña esté visible y evita duplicados al restaurarla', async () => {
		Object.assign(document, { visibilityState: 'hidden' });
		const capture = startCapture(path, allow);
		await vi.runAllTimersAsync();
		expect(currentSession()).toBeUndefined();
		Object.assign(document, { visibilityState: 'visible' });
		document.dispatchEvent(new Event('visibilitychange'));
		window.dispatchEvent(new Event('pagehide'));
		window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
		document.dispatchEvent(new Event('visibilitychange'));
		await vi.runAllTimersAsync();
		expect(send).toHaveBeenCalledTimes(1);
		expect(read().events).toMatchObject([{ name: 'page_view', path }]);
		capture.stop();
	});

	it.each([
		['/isla-saona', 'data-trip-comparison'],
		['/guias/isla-saona-o-isla-catalina', 'data-island-comparison'],
	])('agrupa filtros rápidos en %s sin copiar datos de controles, URLs privadas ni textos de WhatsApp', (page, comparison) => {
		class Link {
			constructor(public hostname: string, public pathname: string, public search: string) {}
			get origin() { return 'https://' + this.hostname; }
			closest(selector: string) { return selector === 'a' || selector.includes(comparison) ? this : null; }
		}
		vi.stubGlobal('Element', Link);
		vi.stubGlobal('location', new URL(page, 'https://canoa.tours'));
		const capture = startCapture(path, allow);
		const dispatch = (name: string, target: Link) =>
			document.dispatchEvent(Object.defineProperty(new Event(name), 'target', { value: target }));
		const link = new Link('canoa.tours', path, '?token=privado');
		dispatch('change', link);
		dispatch('change', link);
		dispatch('click', link);
		dispatch('click', new Link('wa.me', '/123456789012', '?text=privado'));
		window.dispatchEvent(new Event('pagehide'));
		expect(read().events.map((event) => event.name)).toEqual(['page_view', 'comparison_used', 'tour_selected', 'whatsapp_click']);
		expect(read().events[2]).toMatchObject({ tour: path, reason: 'comparison' });
		expect(JSON.stringify(read())).not.toMatch(/privado|123456789012|wa\.me/);
		capture.stop();
	});

	it('reutiliza el identificador de una medición y no envía elementos de la página', async () => {
		const capture = startCapture(path, allow);
		await vi.dynamicImportSettled();
		const measure = { id: 'muestra', name: 'LCP', value: 1650, entries: [{ target: 'privado' }] };
		vital.receive(measure);
		vital.receive({ ...measure, value: 1780 });
		window.dispatchEvent(new Event('pagehide'));
		const [, first, latest] = read().events;
		expect(first).toMatchObject({ name: 'web_vital', metric: 'LCP', value: 1650 });
		expect(latest).toMatchObject({ id: first.id, metric: 'LCP', value: 1780 });
		expect(JSON.stringify(read())).not.toMatch(/privado|muestra|target/);
		capture.stop();
	});

	it('retirar el permiso impide vaciar el lote pendiente o transmitir la reserva', async () => {
		let allowed = true;
		const capture = startCapture(path, () => allowed);
		capture.track('date_selected');
		allowed = false;
		expect(capture.attribution()).toEqual({});
		capture.stop();
		window.dispatchEvent(new Event('pagehide'));
		await vi.runAllTimersAsync();
		expect(send).not.toHaveBeenCalled();
	});

	it('al ocultar la página reintenta una sola vez con los mismos identificadores', async () => {
		send.mockRejectedValue(new Error('offline'));
		const capture = startCapture(path, allow);
		window.dispatchEvent(new Event('pagehide'));
		await vi.runAllTimersAsync();
		expect(send).toHaveBeenCalledTimes(2);
		expect(read(0)).toEqual(read(1));
		expect(send.mock.calls[0][1]).toMatchObject({ credentials: 'same-origin', keepalive: true, referrerPolicy: 'origin' });
		capture.stop();
	});

	it('no genera eventos de rendimiento para una sesión caducada', async () => {
		const capture = startCapture(path, allow);
		vi.setSystemTime(Date.now() + 31 * 60000);
		capture.track('web_vital', { metric: 'INP', value: 125 });
		capture.track('date_selected');
		await vi.runAllTimersAsync();
		expect(read(1).session).not.toBe(read().session);
		expect(read(1).events.map((event) => event.name)).toEqual(['page_view', 'date_selected']);
		capture.stop();
	});
});
