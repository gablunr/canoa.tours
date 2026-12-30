import { islandsContent } from './islas';
import { islandGuideSlug } from './island-route';
import { reviseSamana, needsSamanaUpdate } from './samana';
import { itineraryGuides } from './guides';
import { inlineMarkdown } from '../../lib/guides/inline-markdown';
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
	if (needsSamanaUpdate(row.slug, row.contentUpdatedAt)) return [row.slug, reviseSamana(content)];
	if (row.slug === fiestaGuideSlug && row.contentUpdatedAt < fiestaContentDate) return [row.slug, reviseFiesta(content)];
	if (row.slug === 'snorkel-o-buceo-en-isla-catalina' && row.contentUpdatedAt < catalinaContentDate) return [row.slug, reviseCatalina(content)];
	if (row.slug === planningSlug && row.contentUpdatedAt < adventureContentDate) return [row.slug, revisePlanning(content, itineraryGuides)];
	if (row.slug === buggyGuideSlug && row.contentUpdatedAt < adventureContentDate) return [row.slug, reviseBuggyGuide(content)];
	if (needsZonaColonialUpdate(row.slug, row.contentUpdatedAt)) return [row.slug, reviseZonaColonial(content)];
	if (row.slug === 'que-llevar-a-isla-saona') {
		const reef = itineraryGuides['isla-catalina'];
		const equipment = content.sections.find((section) => section.title === 'Qué cambia según la excursión que elijas');
		if (reef && equipment && !equipment.blocks.some((block) => block.type === 'paragraph' && block.html.includes(reef))) {
			equipment.blocks.push({
				type: 'paragraph',
				html: inlineMarkdown(`Si tu prioridad es ver peces, antes de meter las gafas y el tubo en la mochila compara las opciones de [snorkel y buceo en Isla Catalina](${reef}).`),
			});
		}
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

guideContents[islandGuideSlug] = islandsContent();

export const guideContent = (slug: string): GuideContent | undefined => guideContents[slug];

export const isGuidePublished = (slug: string) => slug in guideContents;
