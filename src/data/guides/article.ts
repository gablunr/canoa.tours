import { inlineMarkdown } from '../../lib/guides/inline-markdown';
import type { GuideContent, GuideBlock } from './guide-content';
import type { Guide } from './guides';

export type Article = Pick<Guide, 'slug' | 'silo' | 'intent' | 'title' | 'description'> & GuideContent;

export const p = (text: string): GuideBlock => ({ type: 'paragraph', html: inlineMarkdown(text) });
export const list = (...items: string[]): GuideBlock => ({ type: 'list', items: items.map(inlineMarkdown) });
export const table = (head: string[], rows: string[][]): GuideBlock => ({
	type: 'table',
	head,
	rows: rows.map(row => row.map(inlineMarkdown)),
});

export function readingMinutes({ answer, sections, faqs }: GuideContent) {
	const text = [
		answer,
		...sections.flatMap(section => [
			section.title,
			...section.blocks.flatMap(block => {
				if (block.type === 'paragraph') return [block.html];
				if (block.type === 'list') return block.items;
				return [...block.head, ...block.rows.flat()];
			}),
		]),
		...faqs.flatMap(faq => [faq.question, faq.answer]),
	];
	return Math.ceil(text.join(' ').replace(/<[^>]*>/g, '').trim().split(/\s+/).length / 200);
}
