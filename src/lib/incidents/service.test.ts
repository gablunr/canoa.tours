import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { maintainIncidents, recordIncident } from './service';

const io = vi.hoisted(() => ({ rpc: vi.fn(), execute: vi.fn(), email: vi.fn() }));
vi.mock('astro:env/server', () => ({
	CANOA_INCIDENT_EMAIL: 'team@example.test', EMAIL_FROM: 'from@example.test', RESEND_API_KEY: 'test',
}));
vi.mock('../supabase/admin', () => ({ supabaseAdmin: { rpc: io.rpc } }));
vi.mock('./delivery', () => ({ sendAlert: io.email }));

beforeEach(() => {
	vi.stubEnv('VERCEL_ENV', 'production');
	vi.spyOn(console, 'error').mockImplementation(() => undefined);
	io.rpc.mockReturnValue({ abortSignal: io.execute });
	io.execute.mockResolvedValue({ data: true, error: null });
});
afterEach(() => {
	vi.restoreAllMocks();
	vi.clearAllMocks();
	vi.unstubAllEnvs();
});

describe('Avisos operativos', () => {
	it('no permite a errores públicos disparar avisos del servidor ni compartir la página', async () => {
		expect(await recordIncident('javascript', '/isla-saona', 'tablet')).toBe(true);
		expect(io.email).not.toHaveBeenCalled();
	});

	it('evita mensajes duplicados cuando otra instancia ya reservó el aviso', async () => {
		io.execute.mockResolvedValueOnce({ data: false, error: null });
		await recordIncident('webhook');
		expect(io.email).not.toHaveBeenCalled();
	});

	it('gestiona caídas de la base sin enviar los detalles del fallo', async () => {
		io.execute.mockRejectedValue(new Error('private data'));
		expect(await recordIncident('email')).toBe(false);
		expect(await recordIncident('checkout')).toBe(false);
		expect(io.email).toHaveBeenCalledExactlyOnceWith('database', expect.anything());
		expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('private data');
	});

	it('un fallo del proveedor queda registrado sin provocar otra entrega', async () => {
		io.email.mockRejectedValueOnce(new Error('private data'));
		expect(await recordIncident('server')).toBe(true);
		expect(io.rpc).toHaveBeenCalledWith('incident_delivery_failed', { p_category: 'server' });
		expect(io.email).toHaveBeenCalledTimes(1);
	});

	it('revisa pagos pendientes durante el mantenimiento', async () => {
		await maintainIncidents();
		expect(io.rpc).toHaveBeenCalledWith('incident_maintain', undefined);
		expect(io.email).toHaveBeenCalledExactlyOnceWith('confirmation', expect.anything());
	});

	it('no envía alertas externas durante una vista previa', async () => {
		vi.stubEnv('VERCEL_ENV', 'preview');
		await recordIncident('email');
		expect(io.email).not.toHaveBeenCalled();
	});
});
