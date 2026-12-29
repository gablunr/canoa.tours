import { afterEach, describe, expect, it, vi } from 'vitest';
import { initAnalyticsControls } from './analytics';

function setup() {
	vi.useFakeTimers();
	const refresh = Object.assign(new EventTarget(), { checked: true, disabled: true });
	const exclusion = Object.assign(new EventTarget(), { checked: false, disabled: true });
	const content = { replaceChildren: vi.fn(), matches: () => false };
	const status = { textContent: '' };
	const selectors = new Map<string, unknown>([
		['[data-analytics-refresh]', refresh],
		['[data-analytics-exclude]', exclusion],
		['[data-analytics-live]', content],
		['[data-refresh-status]', status],
	]);
	const page = Object.assign(new EventTarget(), {
		hidden: false,
		querySelector: (key: string) => selectors.get(key),
		querySelectorAll: () => [],
	});
	const send = vi.fn(async () => new Response(''));
	vi.stubGlobal('localStorage', { getItem: vi.fn(), setItem: vi.fn(), removeItem: vi.fn() });
	vi.stubGlobal('sessionStorage', { removeItem: vi.fn() });
	vi.stubGlobal('fetch', send);
	vi.stubGlobal('window', Object.assign(new EventTarget(), { location: new URL('http://localhost/manage/analytics?tab=live') }));
	vi.stubGlobal('document', page);
	vi.stubGlobal('DOMParser', class {
		parseFromString() {
			return { querySelector: () => ({ childNodes: ['lectura'] }) };
		}
	});
	initAnalyticsControls();
	return { refresh, exclusion, content, status, page, send };
}

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe('controles del informe de actividad', () => {
	it('consulta cada minuto solo con la pestaña visible y la actualización activada', async () => {
		const { refresh, content, page, send, status } = setup();
		await vi.advanceTimersByTimeAsync(60_000);
		expect(content.replaceChildren).toHaveBeenCalledWith('lectura');
		page.hidden = true;
		page.dispatchEvent(new Event('visibilitychange'));
		await vi.advanceTimersByTimeAsync(120_000);
		expect(send).toHaveBeenCalledTimes(1);
		page.hidden = false;
		send.mockResolvedValueOnce(new Response(null, { status: 404 }));
		page.dispatchEvent(new Event('visibilitychange'));
		await vi.advanceTimersByTimeAsync(1);
		expect(status.textContent).toContain('No se pudo actualizar');
		expect(content.replaceChildren).toHaveBeenCalledTimes(1);
		refresh.checked = false;
		refresh.dispatchEvent(new Event('change'));
		await vi.advanceTimersByTimeAsync(120_000);
		expect(send).toHaveBeenCalledTimes(2);
	});

	it('al excluir el navegador elimina la sesión y la atribución anteriores', () => {
		const { exclusion } = setup();
		exclusion.checked = true;
		exclusion.dispatchEvent(new Event('change'));
		expect(localStorage.setItem).toHaveBeenCalledWith('canoa:exclude-analytics', '1');
		expect(sessionStorage.removeItem).toHaveBeenCalledWith('canoa:metrics-session');
		expect(sessionStorage.removeItem).toHaveBeenCalledWith('canoa:utm');
		exclusion.checked = false;
		exclusion.dispatchEvent(new Event('change'));
		expect(localStorage.removeItem).toHaveBeenCalledWith('canoa:exclude-analytics');
	});
});
