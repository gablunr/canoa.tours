import { expect, it, vi } from 'vitest';
import { revisePlanning } from './planning';

vi.mock('../tours/tours', () => ({ tourDetails: [] }));

const original = { answer: '', sections: [], faqs: [] };
const links = {
	samana: '/samana/como-es-un-dia-en-samana',
	'santo-domingo': '/santo-domingo/que-ver-en-la-zona-colonial',
	'isla-catalina': '/isla-catalina/snorkel-o-buceo-en-isla-catalina',
};

function guideLinks(paths: Partial<typeof links>) {
	const { sections } = revisePlanning(original, paths);
	const blocks = sections.flatMap((section) => section.blocks);
	const html = blocks.flatMap((block) => block.type === 'list' ? block.items : block.type === 'paragraph' ? [block.html] : []).join(' ');
	return Array.from(html.matchAll(/href="([^"]+)"/g), (match) => match[1]);
}

it('enlaza las tres guías publicadas una vez desde el itinerario', () => {
	const hrefs = guideLinks(links);
	for (const href of Object.values(links)) expect(hrefs.filter((url) => url === href)).toHaveLength(1);
});

it('omite las guías retiradas sin perder enlaces a las excursiones', () => {
	const hrefs = guideLinks({ samana: links.samana });
	expect(hrefs).toContain(links.samana);
	expect(hrefs).toContain('/isla-catalina/snorkel');
	expect(hrefs).not.toContain(links['isla-catalina']);
	expect(hrefs).not.toContain(links['santo-domingo']);
	expect(hrefs).not.toContain('undefined');
});
