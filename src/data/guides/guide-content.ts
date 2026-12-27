import type { QuestionAndAnswer } from '../../lib/seo/structured-data';
import { publishedGuideRows } from '../../lib/guides/published-guides';
import { renderGuideContent } from '../../lib/guides/render-guide-content';
import { needsZonaColonialUpdate, reviseZonaColonial } from './zona-colonial';
import { vipPassengers } from '../tours/saona';
import type { DestinationId } from '../tours/destinations';

export type GuideBlock =
	| { type: 'paragraph'; html: string }
	| { type: 'list'; items: string[] }
	| { type: 'table'; head: string[]; rows: string[][] };

export interface GuideSection {
	title: string;
	blocks: GuideBlock[];
}

export interface GuideTour {
	destinationId: DestinationId;
	tourSlug: string;
	note: string;
}

export interface GuideContent {
	answer: string;
	sections: GuideSection[];
	faqs: QuestionAndAnswer[];
	tour?: GuideTour;
}

export const guideContents: Record<string, GuideContent> = Object.fromEntries(publishedGuideRows.map((row) => {
	const content = renderGuideContent(row);
	if (needsZonaColonialUpdate(row.slug, row.updatedAt)) return [row.slug, reviseZonaColonial(content)];
	if (row.slug === 'que-llevar-a-isla-saona') {
		for (const section of content.sections) {
			for (const block of section.blocks) {
				if (block.type !== 'table') continue;
				block.rows = block.rows.map((cells) => cells.map((cell) =>
					cell.replace('en grupo de unas 20 personas como máximo', `con un máximo de ${vipPassengers} pasajeros`),
				));
			}
		}
	}
	return [row.slug, content];
}));

export const guideContent = (slug: string): GuideContent | undefined => guideContents[slug];

export const isGuidePublished = (slug: string) => slug in guideContents;
