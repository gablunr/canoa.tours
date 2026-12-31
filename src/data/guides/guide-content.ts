import { guides, guideHref } from './guides';
import { tourDetails, tourDetailsHref } from '../tours/tours';
import type { EditorialBlock } from '../../lib/guides/editorial';
import type { QuestionAndAnswer } from '../../lib/seo/structured-data';
import { publishedGuideRows } from '../../lib/guides/published-guides';
import { renderGuideContent } from '../../lib/guides/render-guide-content';
import type { DestinationId } from '../tours/destinations';

export type GuideBlock =
	| EditorialBlock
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

const available = new Set([...guides.map(guideHref), ...tourDetails.map(tour => tourDetailsHref(tour))]);
const guideContents = new Map(publishedGuideRows.map(row => [row.slug, renderGuideContent(row, available)]));

export const guideContent = (slug: string) => guideContents.get(slug);

export const isGuidePublished = (slug: string) => guideContents.has(slug);
