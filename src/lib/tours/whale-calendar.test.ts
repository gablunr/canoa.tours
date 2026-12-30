import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { APIContext } from 'astro';
import { GET } from '../../pages/api/cron/whale-season';
import { whaleCalendar } from './whale-calendar';
import { whaleDates } from '../../data/tours/samana';

const settings = vi.hoisted(() => ({
	authorized: true, today: '2027-01-15', build: '2027-01-14', deploy: vi.fn(), load: vi.fn(),
}));
vi.mock('astro:env/server', () => ({ VERCEL_DEPLOY_HOOK_URL: 'https://example.test' }));
vi.mock('../manage/site-status', () => ({ currentBuildStartedAt: () => settings.build }));
vi.mock('../deploy-hook', () => ({ triggerRebuild: settings.deploy }));
vi.mock('../supabase/admin', () => ({
	supabaseAdmin: {
		from: () => ({ select() { return this; }, eq() { return this; }, maybeSingle: settings.load }),
	},
}));
vi.mock('../cron', () => ({
	isAuthorizedCron: () => settings.authorized,
	localDate: (_offset?: number, now?: Date) => now?.toISOString().slice(0, 10) ?? settings.today,
	unauthorizedCronResponse: () => new Response(null, { status: 401 }),
}));

const run = () => GET({ request: new Request('https://canoa.tours/api/cron/whale-season') } as APIContext);
const rate = { passenger_type: 'adult', min_age: null, max_age: null } as const;
const prices = [
	{ ...rate, amount: 135, valid_from: '2027-01-15', valid_to: '2027-03-15' },
	{ ...rate, amount: 119, valid_from: '2027-03-16', valid_to: null },
];

beforeEach(() => {
	vi.clearAllMocks();
	settings.authorized = true;
	settings.today = '2027-01-15';
	settings.build = '2027-01-14';
	settings.deploy.mockResolvedValue(true);
	settings.load.mockResolvedValue({ data: { prices }, error: null });
});

describe('Temporada de ballenas en Samaná', () => {
	it('usa las fechas exactas del calendario sin inventar otra temporada', () => {
		expect(whaleDates({ from: '2027-01-15', to: '2027-03-15' })).toBe('Del 15 de enero al 15 de marzo de 2027');
		expect(whaleCalendar(prices, '2026-12-15').featured).toBe(false);
		expect(whaleCalendar(prices, '2026-12-16')).toMatchObject({ featured: true, active: false });
		expect(whaleCalendar(prices, '2027-01-15').active).toBe(true);
		expect(whaleCalendar(prices, '2027-03-15').active).toBe(true);
		expect(whaleCalendar(prices, '2027-03-16')).toMatchObject({ featured: false, active: false, lastChange: '2027-03-16' });
		expect(whaleCalendar(prices, '2028-01-15').window).toBeUndefined();
		expect(whaleCalendar(prices.slice(0, 1), '2027-01-15').window).toBeUndefined();
	});

	it('no anuncia ballenas ante una bajada de precio fuera de temporada', () => {
		const summer = [
			{ ...prices[0], valid_from: '2027-07-01', valid_to: '2027-08-31' },
			{ ...prices[1], valid_from: '2027-09-01' },
		];
		expect(whaleCalendar(summer, '2027-07-15').window).toBeUndefined();
	});

	it('rechaza accesos sin credenciales', async () => {
		settings.authorized = false;
		expect((await run()).status).toBe(401);
		expect(settings.load).not.toHaveBeenCalled();
	});

	it.each(['2026-12-16', '2027-01-15', '2027-03-16'])('recompila únicamente si falta publicar el cambio de %s', async date => {
		settings.build = '2026-12-15';
		settings.today = date;
		expect(await (await run()).json()).toEqual({ requested: true, lastChange: date });
		settings.build = date;
		expect(await (await run()).json()).toEqual({ requested: false });
		expect(settings.deploy).toHaveBeenCalledTimes(1);
	});

	it('informa del error si Vercel no acepta la solicitud', async () => {
		settings.deploy.mockResolvedValue(false);
		expect((await run()).status).toBe(502);
	});
});
