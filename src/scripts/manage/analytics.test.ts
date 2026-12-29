import { afterEach, describe, expect, it, vi } from 'vitest';
import { initAnalyticsControls } from './analytics';

function setup(live = true) {
	vi.useFakeTimers();
	const content = { replaceChildren: vi.fn(), matches: () => false };
	const status = { textContent: '' };
	const selectors = new Map<string, unknown>([
		['[data-analytics-live]', live ? content : null],
		['[data-refresh-status]', status],
	]);
	const page = Object.assign(new EventTarget(), {
		hidden: false,
		querySelector: (key: string) => selectors.get(key),
		querySelectorAll: () => [],
	});
	const send = vi.fn(async () => new Response(''));
	vi.stubGlobal('fetch', send);
	vi.stubGlobal('window', Object.assign(new EventTarget(), { location: new URL('http://localhost/manage/analytics?tab=live') }));
	vi.stubGlobal('document', page);
	vi.stubGlobal('DOMParser', class {
		parseFromString() {
			return { querySelector: () => ({ childNodes: ['lectura'] }) };
		}
	});
	initAnalyticsControls();
	return { content, status, page, send };
}

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe('controles del informe de actividad', () => {
	it('consulta cada minuto solo con la pestaña visible', async () => {
		const { content, page, send, status } = setup();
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
		await vi.advanceTimersByTimeAsync(60_000);
		expect(send).toHaveBeenCalledTimes(3);
		expect(status.textContent).toBe('');
	});

	it('no hace consultas automáticas desde los demás informes', async () => {
		const { send, page } = setup(false);
		page.dispatchEvent(new Event('visibilitychange'));
		await vi.advanceTimersByTimeAsync(120_000);
		expect(send).not.toHaveBeenCalled();
	});
});
