import { afterEach, describe, expect, it, vi } from 'vitest';
import { contentModifiedAt } from './content-dates';
import { latestReviewDateReader } from './sitemap';

afterEach(() => vi.unstubAllGlobals());

describe('fecha de modificación del contenido', () => {
	it('incluye la revisión editorial aunque no haya cambiado la tarifa', () => {
		const revision = contentModifiedAt('tours');
		expect(contentModifiedAt('tours', new Date('2026-12-27'))).toEqual(revision);
		expect(revision.getTime()).toBeGreaterThan(Date.parse('2026-12-27'));
	});

	it('conserva una actualización posterior de los datos', () => {
		const newer = new Date(contentModifiedAt('destinations').getTime() + 1000);
		expect(contentModifiedAt('destinations', newer)).toEqual(newer);
	});

	it('mantiene la fecha editorial de opiniones si no hay reseñas o falla la consulta', async () => {
		const revision = contentModifiedAt('reviews').toISOString();
		expect(await latestReviewDateReader()()).toBe(revision);
		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
		expect(await latestReviewDateReader('https://example.com', 'test')()).toBe(revision);
	});

	it('usa la misma fecha para el sitemap y la página de opiniones', async () => {
		const published = new Date(contentModifiedAt('reviews').getTime() + 1000);
		const fetchReviews = vi.fn().mockResolvedValue(Response.json([{ published_at: published.toISOString() }]));
		vi.stubGlobal('fetch', fetchReviews);
		const read = latestReviewDateReader('https://example.com', 'test');
		expect(await read()).toBe(contentModifiedAt('reviews', published).toISOString());
		expect(await read()).toBe(published.toISOString());
		expect(fetchReviews).toHaveBeenCalledTimes(1);
	});
});
