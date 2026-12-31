import { expect, it, vi } from 'vitest';
import { loadGuideCounts, loadGuideList } from './guide-data';

vi.mock('../../../data/tours/destinations', () => ({ destinations: [] }));
vi.mock('../../../data/tours/tours', () => ({ tourDetails: [] }));
vi.mock('../../../lib/guides/render-guide-content', () => ({}));
vi.mock('../../../lib/supabase/media', () => ({}));

const guide = {
	id: '11111111-2222-4333-8444-555555555555',
	title: 'Comparar las islas',
	slug: 'isla-saona-o-isla-catalina',
	status: 'published',
	silo: 'general',
	search_intent: 'comparar',
	featured: true,
};

function database(rows: typeof guide[]) {
	const request = {
		select: vi.fn().mockReturnThis(),
		eq: vi.fn().mockReturnThis(),
		or: vi.fn().mockReturnThis(),
		order: vi.fn().mockReturnThis(),
		range: vi.fn().mockReturnThis(),
		count: rows.length,
		data: rows,
		error: null,
	};
	const client = { from: () => request } as unknown as Parameters<typeof loadGuideList>[0];
	return { client, request };
}

it('no añade una guía fija a los recuentos ni a los resultados vacíos', async () => {
	const { client } = database([]);
	expect(await loadGuideCounts(client, 'isla')).toEqual({ draft: 0, published: 0 });
	expect(await loadGuideList(client, 'published', 'isla', 0, 10)).toEqual([]);
});

it('muestra la guía de islas con su identificador editable y respeta el rango solicitado', async () => {
	const { client, request } = database([guide]);
	const items = await loadGuideList(client, 'published', '', 0, 10);
	expect(items).toHaveLength(1);
	expect(items[0]).toMatchObject({ id: guide.id, title: guide.title, path: '/guias/' + guide.slug, featured: true });
	expect(request.range).toHaveBeenCalledWith(0, 9);
	await loadGuideList(client, 'published', '', 10, 10);
	expect(request.range).toHaveBeenCalledWith(10, 19);
});
