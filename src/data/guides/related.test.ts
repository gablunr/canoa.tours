import { expect, it } from 'vitest';
import type { Guide } from './guides';
import { relatedGuides } from './related';

type Article = Pick<Guide, 'slug' | 'silo' | 'intent'> & { related?: string[] };

const islands: Article = { slug: 'isla-saona-o-isla-catalina', silo: 'general', intent: 'comparar' };
const packing: Article = { slug: 'que-llevar-a-isla-saona', silo: 'isla-saona', intent: 'preparar' };
const reef: Article = { slug: 'snorkel-o-buceo-en-isla-catalina', silo: 'isla-catalina', intent: 'comparar' };
const port: Article = { slug: 'salidas-desde-bayahibe', silo: 'isla-saona', intent: 'planificar' };
const hike: Article = { slug: 'preparar-el-limon', silo: 'samana', intent: 'preparar' };
const library = [islands, packing, reef, port, hike];

it('respeta el orden editorial publicado y limita las recomendaciones a dos', () => {
	const source = { ...islands, related: [hike.slug, port.slug, reef.slug] };
	expect(relatedGuides(source, library)).toEqual([hike, port]);
});

it('permite cambiar las recomendaciones de una guía existente sin un mapa fijo por slug', () => {
	expect(relatedGuides({ ...islands, related: [reef.slug, packing.slug] }, library)).toEqual([reef, packing]);
	expect(relatedGuides({ ...islands, related: [packing.slug, reef.slug] }, library)).toEqual([packing, reef]);
});

it('completa las lecturas por destino y después por intención', () => {
	expect(relatedGuides(packing, library)).toEqual([port, hike]);
	expect(relatedGuides({ ...packing, related: [] }, library)).toEqual([port, hike]);
});

it('ignora referencias a la propia guía, repetidas o retiradas y completa el hueco disponible', () => {
	const source = { ...packing, related: [packing.slug, 'borrador', reef.slug, reef.slug] };
	expect(relatedGuides(source, library)).toEqual([reef, port]);
	expect(relatedGuides(source, [packing, reef, reef])).toEqual([reef]);
	expect(relatedGuides(source, [packing])).toEqual([]);
});
