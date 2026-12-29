import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { IncidentReport } from './categories';

const db = new PGlite();
const sql = (path: string) => readFile(new URL('../../../' + path, import.meta.url), 'utf8');
const read = async () => (await db.query<{ value: IncidentReport }>('select public.incident_report(7) value')).rows[0].value;
const write = async (category: string, page = '', device = 'server') =>
	(await db.query<{ claimed: boolean }>('select public.incident_record($1,$2,$3) claimed', [category, page, device])).rows[0].claimed;

beforeAll(async () => {
	await db.exec(await sql('tests/analytics/setup.sql'));
	await db.exec(await sql('supabase/migrations/20261229220000_analytics.sql'));
	await db.exec('create table analytics.test_bookings (booking_id uuid primary key references public.bookings(id))');
	await db.exec(await sql('supabase/migrations/20261229233000_incidents.sql'));
}, 30000);

beforeEach(async () => db.exec('reset role; truncate analytics.incidents, analytics.incident_alerts'));
afterAll(async () => db.close());

describe('Registro privado de incidencias', () => {
	it('cierra las tablas y solo acepta las funciones desde el servidor', async () => {
		for (const role of ['anon', 'authenticated', 'service_role']) {
			await db.exec('set role ' + role);
			await expect(db.exec('select * from analytics.incidents')).rejects.toThrow('permission denied');
			await expect(db.exec('select * from analytics.incident_alerts')).rejects.toThrow('permission denied');
			if (role !== 'service_role') {
				await expect(read()).rejects.toThrow('permission denied');
				await expect(write('checkout')).rejects.toThrow('permission denied');
				await expect(db.exec('select public.incident_maintain()')).rejects.toThrow('permission denied');
			}
			await db.exec('reset role');
		}
		await db.exec('set role service_role');
		expect(await write('webhook')).toBe(true);
		expect((await read()).groups).toHaveLength(1);
	});

	it('agrega por dispositivo sin conservar parámetros, errores crudos ni identificadores', async () => {
		expect(await write('javascript', '/isla-saona', 'mobile')).toBe(false);
		expect(await write('javascript', '/isla-saona', 'mobile')).toBe(false);
		expect(await write('javascript', '/isla-saona', 'desktop')).toBe(false);
		await expect(write('TypeError: email')).rejects.toThrow();
		await expect(write('javascript', '/?token=secreto', 'mobile')).rejects.toThrow();
		await expect(write('checkout', '/isla-saona', 'desktop')).rejects.toThrow();
		expect((await read()).groups).toContainEqual(expect.objectContaining({ device: 'mobile', hits: 2 }));
		expect(await write('webhook')).toBe(true);
		expect(await write('webhook')).toBe(false);
		await db.exec("update analytics.incident_alerts set claimed_at = now() - interval '31 minutes'");
		expect(await write('webhook')).toBe(true);
		await db.exec("select public.incident_delivery_failed('webhook')");
		expect((await read()).deliveryFailed).toBe(true);
		await db.exec("update analytics.incidents set day=current_date-366; select public.incident_maintain()");
		expect((await db.query('select * from analytics.incidents')).rows).toHaveLength(0);
	});

	it('solo alerta por anticipos registrados hace más de diez minutos con reserva pendiente y fuera de pruebas', async () => {
		await db.exec(`insert into public.products(key,destination_slug) values ('tour','samana');
			insert into public.bookings(product_id,total) select id,100 from public.products;
			insert into public.payments(booking_id,kind,amount) select id,'deposit',20 from public.bookings;`);
		expect((await read()).pending).toBe(0);
		await db.exec("update public.payments set created_at=now()-interval '11 minutes'");
		expect((await read()).pending).toBe(1);
		await db.exec("update public.payments set status='failed'");
		expect((await read()).pending).toBe(0);
		await db.exec("update public.payments set status='succeeded'; insert into analytics.test_bookings select id from public.bookings");
		expect((await read()).pending).toBe(0);
	});
});
