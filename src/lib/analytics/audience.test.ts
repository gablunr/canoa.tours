import type { APIContext } from 'astro';
import { AuthSessionMissingError } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequest } from '../../middleware';

const auth = vi.hoisted(() => ({ getUser: vi.fn(), member: vi.fn() }));
vi.mock('astro:middleware', () => ({ defineMiddleware: (handler: unknown) => handler }));
vi.mock('../supabase/server', () => ({
	createSupabaseServerClient: () => ({ auth: { getUser: auth.getUser } }),
}));
vi.mock('../supabase/admin', () => ({
	supabaseAdmin: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: auth.member }) }) }) },
}));

async function audience(path: string, cookie = true) {
	const url = new URL(path, 'https://canoa.tours');
	const headers = new Headers({ 'x-staff-role': 'admin' });
	if (cookie) headers.set('cookie', 'session=example');
	const locals = {} as App.Locals;
	const request = new Request(url, { method: 'POST', headers });
	await onRequest({ url, request, locals } as APIContext, async () => new Response(null));
	return locals.analyticsAudience;
}

beforeEach(() => {
	vi.resetAllMocks();
	auth.getUser.mockResolvedValue({ data: { user: { id: 'account' } }, error: null });
	auth.member.mockResolvedValue({ data: null, error: null });
});

describe('Audiencia verificada en servidor', () => {
	it('no hace consultas para una visita anónima ni confía en roles enviados por el cliente', async () => {
		expect(await audience('/api/analytics', false)).toBe('visitor');
		expect(auth.getUser).not.toHaveBeenCalled();
		expect(auth.member).not.toHaveBeenCalled();
	});

	it('ignora las cookies ajenas a una sesión de cuenta', async () => {
		auth.getUser.mockResolvedValue({ data: { user: null }, error: new AuthSessionMissingError() });
		expect(await audience('/api/analytics')).toBe('visitor');
		expect(auth.member).not.toHaveBeenCalled();
	});

	it.each(['/api/analytics', '/_actions/bookings.create'])('refleja los cambios de rol en %s sin depender del navegador', async (path) => {
		auth.member.mockResolvedValueOnce({ data: { role: 'admin' }, error: null });
		expect(await audience(path)).toBe('internal');
		expect(await audience(path)).toBe('visitor');
	});

	it.each(['editor', 'operations'])('mantiene la medición pública para %s con permiso', async (role) => {
		auth.member.mockResolvedValue({ data: { role }, error: null });
		expect(await audience('/api/analytics')).toBe('visitor');
	});

	it('omite la medición cuando no se pudo comprobar la identidad o el rol', async () => {
		auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: new Error() });
		expect(await audience('/api/analytics')).toBe('unknown');
		auth.member.mockResolvedValueOnce({ data: null, error: new Error() });
		expect(await audience('/api/analytics')).toBe('unknown');
	});
});
