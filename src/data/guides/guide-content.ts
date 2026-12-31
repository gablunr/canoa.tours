import { articles } from './articles';
import { islandsContent } from './islas';
import { islandGuideSlug } from './island-route';
import { reviseSamana, needsSamanaUpdate } from './samana';
import { itineraryGuides, publishedPath } from './guides';
import { reviseSaona } from './saona';
import { reviseCatalina } from './catalina';
import { fiestaGuideSlug, reviseFiesta } from './fiesta';
import { planningSlug, buggyGuideSlug, revisePlanning, reviseBuggyGuide } from './planning';
import { catalinaContentDate } from '../tours/catalina';
import { fiestaContentDate } from '../tours/fiesta';
import { adventureContentDate } from '../tours/aventura';
import type { QuestionAndAnswer } from '../../lib/seo/structured-data';
import { publishedGuideRows } from '../../lib/guides/published-guides';
import { renderGuideContent } from '../../lib/guides/render-guide-content';
import { needsZonaColonialUpdate, reviseZonaColonial } from './zona-colonial';
import { saonaContentDate } from '../tours/saona';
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
	if (needsSamanaUpdate(row.slug, row.contentUpdatedAt)) return [row.slug, reviseSamana(content)];
	if (row.slug === fiestaGuideSlug && row.contentUpdatedAt < fiestaContentDate) return [row.slug, reviseFiesta(content)];
	if (row.slug === 'snorkel-o-buceo-en-isla-catalina' && row.contentUpdatedAt < catalinaContentDate) return [row.slug, reviseCatalina(content)];
	if (row.slug === planningSlug && row.contentUpdatedAt < adventureContentDate) return [row.slug, revisePlanning(content, itineraryGuides)];
	if (row.slug === buggyGuideSlug && row.contentUpdatedAt < adventureContentDate) return [row.slug, reviseBuggyGuide(content)];
	if (needsZonaColonialUpdate(row.slug, row.contentUpdatedAt)) return [row.slug, reviseZonaColonial(content)];
	if (row.slug === 'que-llevar-a-isla-saona' && row.contentUpdatedAt < saonaContentDate) {
		return [row.slug, reviseSaona(content, itineraryGuides['isla-catalina'])];
	}
	return [row.slug, content];
}));

for (const article of articles) guideContents[article.slug] ??= article;

guideContents[islandGuideSlug] = islandsContent(publishedPath);

export const guideContent = (slug: string): GuideContent | undefined => guideContents[slug];

export const isGuidePublished = (slug: string) => slug in guideContents;
