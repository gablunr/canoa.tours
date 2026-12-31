import { embedFields, readEmbedFields } from '../../scripts/manage/guide-embed-fields';
import { describe, expect, it } from 'vitest';
import { guideEmbed, parseEmbed, type GuideEmbed } from './guide-embeds';
import { blockTexts, canInsertEmbed, guideToMarkdown, parseGuideMarkdown } from './guide-markdown';

const photo = { src: 'guides/playas/cala-1.webp', alt: 'Una cala de arena' };
const figure = { type: 'figure', ...photo, caption: 'Playa | calas "del sur"', creator: 'Ana', source: 'https://example.org/a.jpg', license: 'CC BY', licenseUrl: 'https://example.org/by' } as const;
const postcard: GuideEmbed = { type: 'postcard', ...photo, question: '¿Qué prefieres?', choices: [['Mar', 'Chapuzón'], ['Arena', 'Descanso']] };
const blocks: GuideEmbed[] = [
	figure, postcard,
	{ type: 'widget', kind: 'days', items: ['5 días', '7 días', '10 días'] },
	{ type: 'widget', kind: 'cover', ...photo, creator: 'Ana', source: figure.source, license: 'CC BY', licenseUrl: figure.licenseUrl, title: 'Dos costas', seoTitle: 'Islas', brandTitle: false, secondCredit: '[Foto](https://example.org)' },
	{ type: 'widget', kind: 'related', items: ['otras-playas'] },
	{ type: 'widget', kind: 'anchor', title: 'como-ir' },
	{ type: 'widget', kind: 'map' },
	{ type: 'widget', kind: 'walk' },
	{ type: 'widget', kind: 'reef' },
	{ type: 'widget', kind: 'islands' },
	{ type: 'widget', kind: 'checklist', title: 'Al salir', items: ['Toalla'] },
];

describe('bloques de la guía', () => {
	it('conserva los datos al abrir y volver a guardar todas las variantes', () => {
		const content = {
			answer: 'Dos islas.',
			sections: [{ title: 'En la playa', blocks: [{ type: 'paragraph' as const, text: 'Una mañana.' }, ...blocks, { type: 'list' as const, items: ['Fin'] }] }],
			faqs: [{ question: '¿Mañana?', answer: 'Hoy mismo.' }],
		};
		const markdown = guideToMarkdown(content);
		expect(parseGuideMarkdown(markdown)).toEqual({ issues: [], content });
		expect(guideToMarkdown(parseGuideMarkdown(markdown).content)).toBe(markdown);
		expect(blockTexts(postcard)).toContain('Chapuzón');
		expect(blockTexts(figure)).not.toContain(figure.source);
	});

	it.each(blocks)('conserva los datos al editar con el diálogo %j', block => {
		const fields = embedFields(block);
		expect(readEmbedFields(key => fields[key] ?? '').data).toEqual(block);
	});

	it('solo permite insertar en el cuerpo de una sección', () => {
		expect(canInsertEmbed('Introducción')).toBe(false);
		expect(canInsertEmbed('Introducción\n## En el mar\nTexto.')).toBe(true);
		expect(canInsertEmbed('## En el mar\n## Preguntas frecuentes\n### ¿Cuándo?')).toBe(false);
	});

	it('detecta errores de línea sin descartar el resto del texto', () => {
		const { issues, content } = parseGuideMarkdown('::widget {"kind":"map"}\n## En el mar\n::postcard {\nTexto\n## Preguntas frecuentes\n::widget {"kind":"map"}');
		expect(issues.map(issue => issue.line)).toEqual([1, 3, 6]);
		expect(content.sections[0].blocks).toEqual([{ type: 'paragraph', text: 'Texto' }]);
	});

	it.each([
		{ ...figure, src: '../a.jpg' }, { ...figure, src: '/a.jpg' }, { ...figure, src: 'https://example.org/a.jpg' },
		{ ...figure, src: 'guides/file.svg' }, { ...figure, licenseUrl: 'javascript:alert(1)' }, { ...figure, source: 'data:text/html,test' },
		{ ...postcard, choices: [['Una sola', 'Respuesta']] }, { ...postcard, choices: [['A', ''], ['B', 'C']] },
		{ type: 'widget', kind: 'script' }, { type: 'widget', kind: 'walk', html: '<script>' },
		{ type: 'widget', kind: 'related', items: ['../url'] }, { type: 'widget', kind: 'anchor', title: 'a b' },
		{ type: 'widget', kind: 'days' }, { type: 'widget', kind: 'days', items: ['5 días'] }, { type: 'widget', kind: 'checklist', items: [] },
		{ type: 'widget', kind: 'cover', src: photo.src }, { type: 'widget', kind: 'map', ...photo },
	])('rechaza bloques inválidos en la acción y el editor %j', block => {
		const { type, ...fields } = block;
		expect(guideEmbed.safeParse(block).success).toBe(false);
		expect(parseEmbed(`::${type} ${JSON.stringify(fields)}`)).toBeNull();
	});
});
