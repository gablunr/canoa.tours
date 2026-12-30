import { expect, it, vi } from 'vitest';
import { reviseBuggyGuide } from './planning';

vi.mock('../tours/tours', () => ({
	tourDetails: ['buggies', 'buggies-predator', 'buggies-bayahibe', 'safari'].map(slug => ({
		productKey: 'aventura/' + slug,
		tour: { slug },
		title: slug,
	})),
	tourDetailsHref: ({ tour }: { tour: { slug: string } }) => '/aventura-punta-cana/' + tour.slug,
}));

it('conserva la lista de equipaje y distingue las paradas de los tres buggies', () => {
	const { sections } = reviseBuggyGuide({ answer: '', sections: [], faqs: [] });
	expect(sections[0].blocks[0].type).toBe('list');
	const table = sections[1].blocks.find(block => block.type === 'table');
	expect(table?.rows).toHaveLength(3);
	const row = (slug: string) => table?.rows.find(([link]) => link.includes('/aventura-punta-cana/' + slug + '"'));
	expect(row('buggies')?.[1]).toContain('Atabey Park o');
	expect(row('buggies-predator')?.[1]).toContain('Cueva Macao');
	expect(row('buggies-predator')?.[1]).not.toContain('Atabey Park');
	expect(row('buggies-bayahibe')?.[1]).toContain('Benerito');
	expect(row('buggies-bayahibe')?.[2]).not.toContain('Bañador');
});
