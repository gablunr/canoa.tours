import { createCatalogTokens, fillCatalogTokens, unknownCatalogTokens } from './catalog-tokens';
import type { EditorialBlock } from './editorial';
import type { GuideBlock, GuideContent, GuideTour } from '../../data/guides/guide-content';
import { fillContentTokens } from '../../data/guides/content-tokens';
import { tourDetails, pickupSummary, durationLabel, tourDetailsHref } from '../../data/tours/tours';
import type { QuestionAndAnswer } from '../seo/structured-data';
import { inlineMarkdown } from './inline-markdown';

const managedPath = /^\/(guias|isla-saona|isla-catalina|samana|santo-domingo|fiesta-punta-cana|aventura-punta-cana)\//;
const catalog = createCatalogTokens(tourDetails, { durationLabel, pickupSummary, tourDetailsHref });
function resolve(text: string) {
	const unavailable = unknownCatalogTokens(text, catalog);
	if (!unavailable.length) return fillCatalogTokens(text, catalog);
	const fallback = Object.fromEntries(unavailable.map(key => [key, key.endsWith(':href') ? '' : 'Consultar disponibilidad']));
	return fillCatalogTokens(text, { ...catalog, ...fallback }).replace(/\[([^\]]+)\]\(\)/g, '$1');
}

export type StoredGuideBlock =
	| EditorialBlock
	| { type: 'paragraph'; text: string }
	| { type: 'list'; items: string[] }
	| { type: 'table'; head: string[]; rows: string[][] };

export interface StoredGuideSection {
	title: string;
	blocks: StoredGuideBlock[];
}

export interface GuideContentSource {
	answer: string;
	sections: unknown;
	faqs: unknown;
	tourProductKey: string | null;
	tourNote: string | null;
}

export const storedArray = <Item>(value: unknown): Item[] => (Array.isArray(value) ? (value as Item[]) : []);

const plainText = (text: string) =>
	fillContentTokens(resolve(text))
		.replace(/\*\*(.+?)\*\*/g, '$1')
		.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1');

function renderBlock(block: StoredGuideBlock, richText: (text: string) => string): GuideBlock {
	if (block.type === 'paragraph') return { type: 'paragraph', html: richText(block.text) };
	if (block.type === 'list') return { type: 'list', items: block.items.map(richText) };
	if (block.type === 'figure') return { ...block, caption: plainText(block.caption) };
	if (block.type === 'postcard') return { ...block, question: plainText(block.question), choices: block.choices.map(([label, answer]) => [plainText(label), plainText(answer)]) };
	if (block.type === 'widget') {
		if (block.kind === 'days' || block.kind === 'checklist') return { ...block, items: block.items?.map(richText) };
		return block;
	}
	return { type: 'table', head: block.head.map(plainText), rows: block.rows.map((row) => row.map(richText)) };
}

function guideTour(productKey: string | null, note: string | null): GuideTour | undefined {
	if (!productKey || !note) return undefined;
	const details = tourDetails.find((candidate) => candidate.productKey === productKey);
	if (!details) return undefined;
	return { destinationId: details.destination.id, tourSlug: details.tour.slug, note: plainText(note) };
}

export function renderGuideContent(source: GuideContentSource, available?: ReadonlySet<string>): GuideContent {
	const richText = (text: string) => {
		const html = inlineMarkdown(resolve(text));
		if (!available) return html;
		return html.replace(/<a href="(\/[^/"?#]+\/[^/"?#]+)(?:[#?][^"]*)?">([^<]*)<\/a>/g,
			(link, path: string, label: string) => available.has(path) || !managedPath.test(path) ? link : label);
	};
	return {
		answer: plainText(source.answer),
		sections: storedArray<StoredGuideSection>(source.sections).map((section) => ({
			title: plainText(section.title),
			blocks: section.blocks.map(block => renderBlock(block, richText)),
		})),
		faqs: storedArray<QuestionAndAnswer>(source.faqs).map((faq) => ({ question: plainText(faq.question), answer: plainText(faq.answer) })),
		tour: guideTour(source.tourProductKey, source.tourNote),
	};
}
