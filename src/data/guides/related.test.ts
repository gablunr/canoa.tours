import { expect, it, vi } from 'vitest';
import { relatedGuides } from './related';
import { guideIntentFor } from './intents';
import type { GuideSilo } from './guides';

vi.mock('../tours/tours', () => ({ tourDetails: [] }));
vi.mock('../tours/destinations', () => ({}));

const guide = (slug: string, silo: GuideSilo) => ({ slug, silo, intent: guideIntentFor(slug) });
const island = guide('isla-saona-o-isla-catalina', 'general');
const packing = guide('que-llevar-a-isla-saona', 'isla-saona');
const reef = guide('snorkel-o-buceo-en-isla-catalina', 'isla-catalina');
const planning = guide('cuantas-excursiones-hacer-en-punta-cana', 'general');
const guides = [
	island, packing, reef, planning,
	guide('que-ropa-llevar-a-los-buggies', 'aventura'),
	guide('que-saber-antes-de-ir-a-coco-bongo', 'fiesta'),
	guide('como-es-un-dia-en-samana', 'samana'),
	guide('que-ver-en-la-zona-colonial', 'santo-domingo'),
];

it('ofrece dos lecturas por guía y enlaza las ocho guías desde otros artículos', () => {
	const incoming = new Set();
	for (const source of guides) {
		const recommendations = relatedGuides(source, guides);
		expect(new Set(recommendations).size).toBe(2);
		expect(recommendations).not.toContain(source);
		for (const recommendation of recommendations) incoming.add(recommendation);
	}
	expect(incoming).toEqual(new Set(guides));
	expect(relatedGuides(island, guides)).toEqual([packing, reef]);
});

it('omite artículos retirados o repetidos y prioriza el mismo destino en guías nuevas', () => {
	expect(relatedGuides(island, [island, reef, reef])).toEqual([reef]);
	expect(relatedGuides(island, [island])).toEqual([]);
	expect(relatedGuides(guide('otra', 'isla-saona'), guides)).toEqual([packing, planning]);
});
