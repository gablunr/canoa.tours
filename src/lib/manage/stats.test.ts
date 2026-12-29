import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadDashboard } from './stats';

const filtered = vi.hoisted(() => vi.fn());
vi.mock('../supabase/admin', () => ({ supabaseAdmin: { rpc: filtered } }));

const range = { p_from: '2026-01-01', p_to: '2026-01-07' };
const occupancy = [{ seats_sold: 5 }];
const commercial = {
	summary: { gross_sales: 100 },
	dailySeries: [{ day: range.p_from, bookings_sold: 1 }],
	productRanking: [{ product_key: 'saona' }],
	sources: [{ source: 'google' }],
	couponUsage: [{ code: 'BONO' }],
};

const query = (denied?: string) => {
	const rpc = async (name: string) => {
		if (name === denied) return { error: { message: 'forbidden' } };
		if (name === 'admin_summary') return { data: [{ gross_sales: 300 }] };
		return { data: name === 'admin_occupancy' ? occupancy : [] };
	};
	return loadDashboard({ rpc } as unknown as Parameters<typeof loadDashboard>[0], range.p_from, range.p_to);
};

beforeEach(() => {
	filtered.mockReset().mockResolvedValue({ data: commercial });
});

describe('Resumen del equipo', () => {
	it('respeta los permisos de las funciones originales antes de solicitar el detalle sin pruebas', async () => {
		await expect(query('admin_summary')).rejects.toMatchObject({ message: 'forbidden' });
		expect(filtered).not.toHaveBeenCalled();
	});

	it('conserva el resumen habitual si no se encontraron pruebas', async () => {
		filtered.mockResolvedValueOnce({ data: null });
		expect(await query()).toMatchObject({ summary: { gross_sales: 300 }, occupancy });
	});

	it('filtra los importes sin modificar el cupo operativo', async () => {
		expect(await query()).toEqual({ ...commercial, occupancy });
		expect(filtered).toHaveBeenCalledExactlyOnceWith('analytics_dashboard', { ...range, p_coupons: true });
	});

	it('mantiene los cupones privados para operaciones', async () => {
		expect(await query('admin_coupon_usage')).toMatchObject({ couponUsage: [], summary: commercial.summary });
		expect(filtered).toHaveBeenCalledExactlyOnceWith('analytics_dashboard', { ...range, p_coupons: false });
	});

	it('evita mostrar importes con pruebas si falla su exclusión', async () => {
		filtered.mockResolvedValueOnce({ error: { message: 'failed' } });
		await expect(query()).rejects.toMatchObject({ message: 'failed' });
	});
});
