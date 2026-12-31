import { z } from 'astro/zod';

const line = (max: number) => z.string().trim().min(1).max(max).regex(/^[^\r\n]+$/);
export const media = line(500).regex(/^(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.(?:jpe?g|png|webp|avif)$/i, 'Usa una ruta de imagen de la biblioteca.');
const alt = line(300);
const url = z.url({ protocol: /^https$/ }).max(2048);
const pair = z.tuple([line(200), line(1000)]);

export const widgetNames = {
	reef: 'Arrecife de Catalina',
	walk: 'Paseo por la Zona Colonial',
	days: 'Plan por días',
	checklist: 'Lista para marcar',
	islands: 'Comparador de islas',
	map: 'Mapa',
	cover: 'Portada',
	related: 'Guías relacionadas',
	anchor: 'Ancla de sección',
};

const credits = {
	creator: line(200).optional(), source: url.optional(), license: line(120).optional(), licenseUrl: url.optional(),
};
const cover = {
	src: media.optional(), alt: alt.optional(), ...credits, seoTitle: line(200).optional(),
	brandTitle: z.boolean().optional(), secondCredit: line(1500).optional(),
};
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const guideEmbed = z.discriminatedUnion('type', [
	z.strictObject({
		type: z.literal('figure'), src: media, alt, caption: z.string().trim().max(1000),
		...credits,
	}),
	z.strictObject({
		type: z.literal('postcard'), src: media, alt, question: line(300), choices: z.array(pair).min(2).max(8),
	}),
	z.strictObject({
		type: z.literal('widget'), kind: z.enum(Object.keys(widgetNames) as (keyof typeof widgetNames)[]),
		title: line(500).optional(), items: z.array(line(1000)).min(1).max(30).optional(),
		...cover,
	}),
]).superRefine((block, ctx) => {
	if (block.type !== 'widget') return;
	const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
	if ((block.src || block.alt) && (block.kind !== 'cover' || !block.src || !block.alt)) fail('La segunda imagen de portada necesita ruta y texto alternativo.');
	if (block.kind !== 'cover' && Object.keys(cover).some(key => key in block)) fail('Los datos de portada solo se admiten en ese bloque.');
	if (block.kind === 'anchor' && !slug.test(block.title ?? '')) fail('Escribe un ancla en minúsculas con palabras separadas por guiones.');
	if (['days', 'checklist', 'related'].includes(block.kind) && !block.items) fail('Escribe al menos un elemento.');
	if (block.kind === 'days' && block.items?.length !== 3) fail('Escribe tres planes, uno para cada estancia de 5, 7 y 10 días.');
	if (block.kind === 'related' && block.items?.some(item => !slug.test(item))) fail('Escribe una dirección de guía por línea, sin barras ni espacios.');
});

export type GuideEmbed = z.infer<typeof guideEmbed>;

export function embedMarkdown(block: GuideEmbed) {
	const { type, ...fields } = guideEmbed.safeParse(block).data ?? block;
	return `::${type} ${JSON.stringify(fields)}`;
}

export function parseEmbed(line: string): GuideEmbed | null {
	const match = /^::(figure|postcard|widget)\s+(.+)$/.exec(line.trim());
	if (!match) return null;
	try {
		const fields = JSON.parse(match[2]);
		if (!fields || typeof fields !== 'object' || Object.hasOwn(fields, 'type')) return null;
		return guideEmbed.safeParse({ type: match[1], ...fields }).data ?? null;
	} catch {
		return null;
	}
}
