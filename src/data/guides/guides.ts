import { editorialSettings, type WidgetBlock } from '../../lib/guides/editorial';
import { guideIntentFor, guideIntents, type GuideIntent } from './intents';
import { samanaGuideSlug } from './samana';
import type { SiteImage } from '../../lib/images';
import { latestDate } from '../../lib/format';
import { publishedGuideRows } from '../../lib/guides/published-guides';
import { destinationHref, destinations, findDestination, type DestinationId } from '../tours/destinations';
import { zonaColonialSlug } from './zona-colonial';
import { routes } from '../site/routes';

export type GuideSilo = DestinationId | 'general';

export interface Guide {
	intent: GuideIntent;
	slug: string;
	silo: GuideSilo;
	title: string;
	seoTitle?: string;
	brandTitle?: boolean;
	description: string;
	image: SiteImage;
	imageAlt: string;
	readingMinutes: number;
	publishedAt: Date;
	updatedAt?: Date;
	featured?: boolean;
	cover?: WidgetBlock;
	related?: string[];
}

export interface GuideGroup {
	silo: GuideSilo;
	anchor: string;
	title: string;
	guides: Guide[];
}

export const guidesIntro =
	'Organiza tus días en Punta Cana, compara excursiones a Saona y Catalina y descubre qué llevar a cada salida con las guías de Canoa Tours.';

const siloIds = new Set<string>(['general', ...destinations.map((destination) => destination.id)]);
const isGuideSilo = (silo: string): silo is GuideSilo => siloIds.has(silo);

export const guides: Guide[] = publishedGuideRows.flatMap((row) =>
	isGuideSilo(row.silo)
		? [
				{
					slug: row.slug,
					intent: guideIntentFor(row.slug, row.intent),
					silo: row.silo,
					title: row.title,
					description: row.description,
					image: row.image,
					imageAlt: row.imageAlt,
					readingMinutes: row.readingMinutes,
					publishedAt: row.publishedAt,
					updatedAt: row.updatedAt,
					featured: row.featured,
					...editorialSettings(row.sections),
				},
			]
		: [],
);

export const guidesUpdatedAt = latestDate(guides.map((guide) => guide.updatedAt ?? guide.publishedAt));

function siloDetails(silo: GuideSilo) {
	if (silo === 'general') return { anchor: 'planear-el-viaje', title: 'Planear el viaje' };

	const destination = findDestination(silo);
	return { anchor: destination.slug, title: destination.name };
}

export const guideSiloTitle = (silo: GuideSilo) => siloDetails(silo).title;

export const guideHref = (guide: Guide) =>
	guide.silo === 'general' ? `${routes.guides}/${guide.slug}` : `${destinationHref(findDestination(guide.silo))}/${guide.slug}`;

export function guideRevision(slug: string) {
	const guide = guides.find(item => item.slug === slug);
	return guide?.updatedAt ?? guide?.publishedAt;
}

export function publishedPath(slug: string) {
	const guide = guides.find((item) => item.slug === slug);
	return guide && guideHref(guide);
}

export const itineraryGuides: Partial<Record<DestinationId, string>> = {
	samana: publishedPath(samanaGuideSlug),
	'santo-domingo': publishedPath(zonaColonialSlug),
	'isla-catalina': publishedPath('snorkel-o-buceo-en-isla-catalina'),
};

export const guideReadingTime = (guide: Guide) => `${guide.readingMinutes} min de lectura`;

export const guideCountLabel = (count: number) => `${count} ${count === 1 ? 'guía' : 'guías'}`;

export const featuredGuide: Guide | undefined = guides.find((guide) => guide.featured) ?? guides[0];

const siloOrder: GuideSilo[] = ['general', ...destinations.map((destination) => destination.id)];

export const siloGuides = (silo: GuideSilo) => guides.filter((guide) => guide.silo === silo);

export const guideGroups: GuideGroup[] = siloOrder.flatMap((silo) => {
	const groupGuides = siloGuides(silo);
	return groupGuides.length > 0 ? [{ silo, ...siloDetails(silo), guides: groupGuides }] : [];
});

export const guideSiloHref = (silo: GuideSilo) => (silo === 'general' ? routes.guides : destinationHref(findDestination(silo)));

export const activeGuideIntents = guideIntents.filter(({ id }) => guides.some(guide => guide.intent === id));

const directoryIntents = [
	...activeGuideIntents.filter(({ id }) => id === featuredGuide?.intent),
	...activeGuideIntents.filter(({ id }) => id !== featuredGuide?.intent),
];

export const directoryGuides = [
	...(featuredGuide ? [featuredGuide] : []),
	...directoryIntents.flatMap(({ id }) => guides.filter(guide => guide.intent === id && guide !== featuredGuide)),
];
