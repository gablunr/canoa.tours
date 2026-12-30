import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { guideIntents } from '../../data/guides/intents';

const db = new PGlite();
const previous = new Date('2026-09-28T00:00:00Z');
const seed = async () => db.exec(`truncate public.guides;
	insert into public.guides (slug, title, updated_at) values ('guia', 'Guía', '${previous.toISOString()}');`);
const storedDate = async () => (await db.query<{ value: Date | null }>('select content_updated_at as value from public.guides')).rows[0].value;

beforeAll(async () => {
	const migration = await readFile(new URL('../../../supabase/migrations/20261230220000_guide_search_intent.sql', import.meta.url), 'utf8');
	await db.exec(`create role anon;
		create role authenticated;
		create table public.guides (
			slug text, silo text, title text, description text, answer text, sections jsonb, faqs jsonb,
			tour_product_id uuid, tour_note text, updated_at timestamptz, featured boolean
		);`);
	await seed();
	await db.exec(migration);
	await db.exec(migration);
	expect(await storedDate()).toBeNull();
}, 30000);

beforeEach(seed);
afterAll(async () => db.close());

describe('Intención de búsqueda en las guías', () => {
	it('solo admite las intenciones del editor o un valor sin asignar', async () => {
		for (const { id } of guideIntents) await db.query('update public.guides set search_intent = $1', [id]);
		await expect(db.exec("update public.guides set search_intent = 'otra'")).rejects.toThrow('guides_search_intent_check');
	});

	it('conserva la fecha editorial al cambiar de grupo o destacar una guía', async () => {
		await db.exec("update public.guides set updated_at = now(), search_intent = 'comparar'");
		await db.exec('update public.guides set updated_at = now(), featured = true');
		expect(await storedDate()).toEqual(previous);
	});

	it('registra una revisión real del contenido y la conserva en cambios posteriores', async () => {
		await db.exec("update public.guides set sections = '[{}]', updated_at = now()");
		const revision = await storedDate();
		expect(revision).toBeInstanceOf(Date);
		expect(revision).not.toEqual(previous);
		await db.exec("update public.guides set search_intent = 'preparar', updated_at = now()");
		expect(await storedDate()).toEqual(revision);
	});
});
