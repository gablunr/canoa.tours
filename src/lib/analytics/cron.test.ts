import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { APIContext } from 'astro';
import { GET } from '../../pages/api/cron/analytics';

const server = vi.hoisted(() => ({ enabled: true, rpc: vi.fn(), authorized: true, run: vi.fn(), maintain: vi.fn() }));
vi.mock('astro:env/server', () => ({ get CANOA_ANALYTICS_ENABLED() { return server.enabled; } }));
vi.mock('../incidents/service', () => ({ maintainIncidents: server.maintain }));
vi.mock('../supabase/admin', () => ({ supabaseAdmin: { rpc: server.rpc } }));
vi.mock('../cron', () => ({
	isAuthorizedCron: () => server.authorized,
	unauthorizedCronResponse: () => new Response(null, { status: 401 }),
}));

const run = (check = false) => {
	const url = new URL('https://canoa.tours/api/cron/analytics' + (check ? '?check=1' : ''));
	return GET({ url, request: new Request(url) } as APIContext);
};

beforeEach(() => {
	vi.clearAllMocks();
	server.enabled = true;
	server.authorized = true;
	server.rpc.mockReturnValue({ abortSignal: server.run });
	server.run.mockResolvedValue({ error: null });
});

describe('Mantenimiento privado de analíticas', () => {
	it('no permite ninguna tarea sin credenciales', async () => {
		server.authorized = false;
		expect((await run()).status).toBe(401);
		expect((await run(true)).status).toBe(401);
		expect(server.rpc).not.toHaveBeenCalled();
	});

	it('mantiene la purga durante una pausa y bloquea la prueba manual', async () => {
		server.enabled = false;
		expect((await run(true)).status).toBe(403);
		expect((await run()).status).toBe(200);
		expect(server.rpc).toHaveBeenCalledExactlyOnceWith('analytics_maintain');
		expect(server.maintain).toHaveBeenCalledTimes(1);
	});

	it('la prueba autorizada es independiente de la purga y no filtra errores de la base', async () => {
		server.run.mockRejectedValueOnce(new Error('internal'));
		const response = await run(true);
		expect(response.status).toBe(503);
		expect(await response.json()).toEqual({ ok: false });
		expect(server.rpc).toHaveBeenCalledExactlyOnceWith('analytics_check');
		expect(server.maintain).not.toHaveBeenCalled();
	});
});
