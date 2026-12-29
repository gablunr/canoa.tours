import type { APIContext } from 'astro';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { watchBrowserErrors } from '../../scripts/incidents';
import { POST } from '../../pages/api/incidents';

const events = vi.hoisted(() => ({ record: vi.fn(), allow: vi.fn(), enabled: true }));
vi.mock('../analytics/runtime', () => ({
	get enabled() { return events.enabled; },
	analyticsCatalog: async () => ({ pages: new Set(['/', '/samana']) }),
}));
vi.mock('./service', () => ({ recordIncident: events.record }));
vi.mock('../../scripts/analytics/preferences', () => ({ preference: events.allow }));

const sample = { path: '/samana', category: 'javascript' };
const origin = 'https://canoa.tours';
const post = (body: object, audience = 'visitor', overrides = {}) => {
	const url = new URL('/api/incidents', origin);
	const headers = { origin, 'content-type': 'application/json', 'user-agent': 'iPhone', 'x-canoa-analytics': '1', ...overrides };
	const request = new Request(url, { method: 'POST', headers, body: JSON.stringify(body) });
	return POST({ request, url, clientAddress: '192.0.2.1', locals: { analyticsAudience: audience } } as APIContext);
};

beforeEach(() => {
	events.enabled = true;
	events.record.mockResolvedValue(true);
});

afterEach(() => {
	vi.clearAllMocks();
	vi.unstubAllGlobals();
});

describe('Incidencias en páginas públicas', () => {
	it('verifica el catálogo y clasifica el dispositivo en servidor', async () => {
		expect((await post(sample)).status).toBe(204);
		expect(events.record).toHaveBeenCalledExactlyOnceWith('javascript', '/samana', 'mobile');
	});

	it.each([{ path: '/manage' }, { path: '/samana?token=private' }, { category: 'webhook' }, { email: 'secret' }, { message: 'private' }])('descarta datos fuera de contrato', async (extra) => {
		expect((await post({ ...sample, ...extra })).status).toBe(400);
		expect(events.record).not.toHaveBeenCalled();
	});

	it('omite administradores, rastreadores, orígenes ajenos y medición pausada', async () => {
		expect((await post(sample, 'internal')).status).toBe(204);
		expect((await post(sample, 'unknown')).status).toBe(204);
		expect((await post(sample, 'visitor', { 'user-agent': 'Googlebot' })).status).toBe(204);
		expect((await post(sample, 'visitor', { origin: 'https://otro.test' })).status).toBe(403);
		events.enabled = false;
		expect((await post(sample)).status).toBe(403);
		expect(events.record).not.toHaveBeenCalled();
	});

	it('exige permiso activo, excluye el pago y descarta detalles del error y parámetros de URL', () => {
		const send = vi.fn<typeof fetch>().mockResolvedValue(new Response());
		const querySelector = vi.fn().mockReturnValueOnce({}).mockReturnValue(null);
		vi.stubGlobal('window', new EventTarget());
		vi.stubGlobal('document', { querySelector });
		vi.stubGlobal('location', new URL('/samana?private=value', origin));
		vi.stubGlobal('fetch', send);
		events.allow.mockReturnValue(null);
		watchBrowserErrors();
		const issue = Object.assign(new Event('error'), { message: 'sensitive' });
		window.dispatchEvent(issue);
		events.allow.mockReturnValue('allow');
		querySelector.mockReturnValueOnce({});
		window.dispatchEvent(issue);
		expect(send).not.toHaveBeenCalled();
		window.dispatchEvent(issue);
		window.dispatchEvent(issue);
		events.allow.mockReturnValue('deny');
		window.dispatchEvent(new Event('unhandledrejection'));
		expect(send).toHaveBeenCalledTimes(1);
		expect(JSON.parse(String(send.mock.calls[0][1]?.body))).toEqual(sample);
		expect(send.mock.calls[0][1]?.referrerPolicy).toBe('no-referrer');
	});
});
