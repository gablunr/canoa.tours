import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAnalytics } from './analytics';

const server = vi.hoisted(() => ({
	rpc: vi.fn(), abortSignal: vi.fn(), catalog: vi.fn(), summary: vi.fn(), enabled: false,
}));
vi.mock('../supabase/admin', () => ({ supabaseAdmin: { rpc: server.rpc } }));
vi.mock('../analytics/runtime', () => ({
	analyticsCatalog: server.catalog,
	get enabled() { return server.enabled; },
}));

const data = { events: [], sales: [], health: { first: null, last: null, aggregated: null, bytes: 0 } };
const request = (query: string, staffRole: App.Locals['staffRole'] = 'admin') => loadAnalytics({
	url: new URL('https://canoa.tours/manage/analytics?' + query),
	locals: { staffRole, supabase: { rpc: server.summary } } as unknown as App.Locals,
});

beforeEach(() => {
	vi.clearAllMocks();
	server.enabled = true;
	server.catalog.mockResolvedValue({ tours: new Map() });
	server.summary.mockReturnValue({ abortSignal: async () => ({ data: [] }) });
	server.rpc.mockReturnValue({ abortSignal: server.abortSignal });
	server.abortSignal.mockResolvedValue({ data });
});

describe('Carga privada de Analíticas', () => {
	it.each([null, 'editor'] as const)('no consulta ni siquiera el catálogo para el rol %s', async (role) => {
		await expect(request('', role)).rejects.toThrow('forbidden');
		expect(server.catalog).not.toHaveBeenCalled();
		expect(server.rpc).not.toHaveBeenCalled();
		expect(server.summary).not.toHaveBeenCalled();
	});

	it('informa del límite de consulta y se recupera sin retener el fallo en caché', async () => {
		server.abortSignal.mockResolvedValueOnce({ error: { message: 'analytics_report_too_large' } });
		expect((await request('range=30')).status).toBe('limit');
		expect((await request('range=30')).status).toBe('ok');
		expect(server.rpc).toHaveBeenCalledTimes(2);
	});

	it('separa la caché de tráfico y rendimiento y no trae ventas para los filtros de rendimiento', async () => {
		await request('tab=tours');
		await request('tab=acquisition', 'operations');
		await request('tab=performance&device=mobile');
		await request('tab=performance&device=desktop');
		expect(server.rpc).toHaveBeenCalledTimes(2);
		expect(server.rpc).toHaveBeenNthCalledWith(1, 'analytics_report', expect.objectContaining({ p_mode: 'traffic' }));
		expect(server.rpc).toHaveBeenNthCalledWith(2, 'analytics_report', expect.objectContaining({ p_mode: 'vitals' }));
		expect(server.summary).toHaveBeenCalledTimes(2);
	});

	it('solo consulta el histórico para los periodos largos y las selecciones segmentadas', async () => {
		server.abortSignal.mockResolvedValue({ data: { rows: [], health: data.health } });
		const historical = await request('tab=tours&range=365');
		expect(historical).toMatchObject({ days: 365, historical: true });
		const custom = await request('tab=funnel&country=ES&device=mobile');
		expect(custom).toMatchObject({ historical: true, filters: { country: 'ES', device: 'mobile' } });
		expect(server.rpc).toHaveBeenNthCalledWith(1, 'analytics_history', { p_from: historical.from, p_to: historical.to });
		expect(server.rpc).toHaveBeenNthCalledWith(2, 'analytics_history', { p_from: custom.from, p_to: custom.to });
	});

	it('muestra el histórico por guía incluso en los periodos cortos', async () => {
		server.catalog.mockResolvedValue({ guides: new Map([['/guias/viaje', 'Viaje']]), tours: new Map() });
		server.abortSignal.mockResolvedValueOnce({ data: { rows: [], health: data.health } });
		const report = await request('tab=acquisition&group=guides&range=30');
		expect(report).toMatchObject({ historical: true, guideEntries: [{ label: 'Viaje', sessions: 0 }] });
		expect(server.rpc).toHaveBeenCalledWith('analytics_history', { p_from: report.from, p_to: report.to });
	});

	it('habilita la lectura de actividad durante la pausa sin exponer errores internos', async () => {
		server.enabled = false;
		server.abortSignal.mockRejectedValueOnce(new Error('database connection failure'));
		expect((await request('tab=live')).status).toBe('unavailable');
		const report = await request('tab=live');
		expect(report.status).toBe('paused');
		expect(server.rpc).toHaveBeenCalledWith('analytics_recent');
		expect(server.summary).not.toHaveBeenCalled();
		expect(server.catalog).not.toHaveBeenCalled();
	});
});
