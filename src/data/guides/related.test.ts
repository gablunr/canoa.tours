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

it('conecta las diez guías nuevas con las ocho originales sin dejar lecturas aisladas', () => {
	const library = [
		...guides,
		guide('saona-vip-o-first-class', 'isla-saona'),
		guide('como-ir-a-isla-saona-desde-bayahibe', 'isla-saona'),
		guide('la-pared-o-el-acuario-snorkel-isla-catalina', 'isla-catalina'),
		guide('temporada-de-ballenas-en-samana', 'samana'),
		guide('que-ver-en-los-tres-ojos-desde-punta-cana', 'santo-domingo'),
		guide('safari-dominicano-o-buggies', 'aventura'),
		guide('coco-bongo-vs-imagine-vs-party-boat', 'fiesta'),
		guide('speed-boat-vs-parasailing', 'aventura'),
		guide('excursiones-con-ninos-en-punta-cana', 'general'),
		guide('presupuesto-excursiones-punta-cana-en-pareja', 'general'),
	];
	const incoming = new Set(library.flatMap(source => relatedGuides(source, library)));
	expect(incoming).toEqual(new Set(library));
});
