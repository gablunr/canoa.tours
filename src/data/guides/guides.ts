import { articleGuides } from './articles';
import { guideIntentFor, guideIntents, type GuideIntent } from './intents';
import { islandGuideDate, islandGuideSlug, islandGuideTitle, islandGuideReadingMinutes } from './island-route';
import saona from '../../assets/images/islas/saona.jpg';
import { fiestaGuideSlug } from './fiesta';
import { samanaGuideSlug } from './samana';
import { planningSlug, buggyGuideSlug } from './planning';
import type { SiteImage } from '../../lib/images';
import { latestDate } from '../../lib/format';
import { publishedGuideRows } from '../../lib/guides/published-guides';
import { destinationHref, destinations, findDestination, type DestinationId } from '../tours/destinations';
import { zonaColonialSlug } from './zona-colonial';
import { tourDetails } from '../tours/tours';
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

const editorialDate = new Date('2026-12-28');

const guideRevisions: Record<string, Date> = {
	[planningSlug]: islandGuideDate,
	'snorkel-o-buceo-en-isla-catalina': islandGuideDate,
	'que-llevar-a-isla-saona': islandGuideDate,
	[samanaGuideSlug]: tourDetails.find((tour) => tour.productKey === 'samana/3-maravillas')?.updatedAt ?? editorialDate,
};

const copy: Record<string, Partial<Pick<Guide, 'title' | 'seoTitle' | 'brandTitle' | 'description' | 'readingMinutes'>>> = {
	[samanaGuideSlug]: {
		title: 'Cómo es un día en Samaná desde Punta Cana',
		description: 'Compara un día de playa y miradores con la ruta a la cascada El Limón. Consulta tiempos de viaje, recogida y temporada de ballenas en Samaná.',
		readingMinutes: 5,
	},
	[fiestaGuideSlug]: {
		title: 'Qué llevar a Coco Bongo Punta Cana y a qué hora llegar',
		seoTitle: 'Qué llevar a Coco Bongo Punta Cana y a qué hora ir',
		brandTitle: false,
		description: 'Qué ropa ponerte, qué documento llevar y cómo elegir entrada para Coco Bongo Punta Cana. Revisa la recogida y el regreso al hotel antes de salir.',
		readingMinutes: 4,
	},
	'snorkel-o-buceo-en-isla-catalina': {
		seoTitle: '¿Snorkel o buceo en Isla Catalina?',
		description: 'Para ver peces desde la superficie, elige snorkel en El Acuario. Si prefieres bajar con botella, descubre cuándo pedir un bautismo y cuándo necesitas el PADI.',
		readingMinutes: 4,
	},
	[buggyGuideSlug]: {
		description: 'Ponte ropa oscura y calzado cerrado. Si vas a Macao, lleva el traje de baño debajo. Consulta qué guardar en la mochila para cada ruta.',
		readingMinutes: 3,
	},
	[planningSlug]: {
		seoTitle: '¿Cuántas excursiones hacer en Punta Cana en una semana?',
		brandTitle: false,
		description: 'En una semana caben dos excursiones de día completo y una salida corta. Elige un plan para 5, 7 o 10 días y revisa qué días sale cada excursión.',
		readingMinutes: 5,
	},
	'que-llevar-a-isla-saona': {
		seoTitle: 'Qué llevar a Isla Saona en la mochila',
		readingMinutes: 5,
		description: 'Lleva el bañador puesto, toalla, protector solar biodegradable y efectivo en billetes pequeños. Consulta qué plásticos debes dejar en el hotel.',
	},
	[zonaColonialSlug]: {
		seoTitle: 'Zona Colonial de Santo Domingo a pie en 90 minutos',
		brandTitle: false,
		description: 'Sigue el mapa desde la plaza de España por la calle Las Damas hasta la Catedral. Descubre qué ver gratis y qué visitas requieren entrada.',
		readingMinutes: 6,
	},
};

export const guides: Guide[] = publishedGuideRows.flatMap((row) =>
	row.slug !== islandGuideSlug && isGuideSilo(row.silo)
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
					updatedAt: copy[row.slug] ? latestDate([row.updatedAt, editorialDate, guideRevisions[row.slug] ?? editorialDate]) : row.updatedAt,
					featured: Boolean(row.intent && row.featured),
					...(editorialDate > row.contentUpdatedAt && copy[row.slug]),
				},
			]
		: [],
);

guides.unshift({
	slug: islandGuideSlug,
	intent: guideIntentFor(islandGuideSlug),
	silo: 'general',
	title: islandGuideTitle,
	seoTitle: 'Isla Saona o Isla Catalina, ¿cuál elegir desde Punta Cana?',
	brandTitle: false,
	description: '¿Tres playas y piscina natural o snorkel en el arrecife? Compara Saona VIP, First Class y Catamarán con Isla Catalina y calcula el precio desde tu hotel.',
	image: saona,
	imageAlt: 'Palmeras y agua transparente en Isla Saona',
	readingMinutes: islandGuideReadingMinutes,
	publishedAt: islandGuideDate,
	updatedAt: latestDate([islandGuideDate, ...tourDetails.filter((tour) => /^isla-(saona|catalina)\//.test(tour.productKey)).map((tour) => tour.updatedAt ?? islandGuideDate)]),
	featured: !guides.some((guide) => guide.featured),
});

for (const article of articleGuides) {
	if (!guides.some(guide => guide.slug === article.slug)) guides.push(article);
}

const guideEdition = new Date('2026-12-30T23:27:00Z');
for (const guide of guides) {
	if (guide.slug in copy || guide.slug === islandGuideSlug) {
		guide.updatedAt = latestDate([guideEdition, guide.updatedAt ?? guide.publishedAt]);
	}
}

export const guidesUpdatedAt = latestDate(guides.map((guide) => guide.updatedAt ?? guide.publishedAt));

function siloDetails(silo: GuideSilo) {
	if (silo === 'general') return { anchor: 'planear-el-viaje', title: 'Planear el viaje' };

	const destination = findDestination(silo);
	return { anchor: destination.slug, title: destination.name };
}

export const guideSiloTitle = (silo: GuideSilo) => siloDetails(silo).title;

export const guideHref = (guide: Guide) =>
	guide.silo === 'general' ? `${routes.guides}/${guide.slug}` : `${destinationHref(findDestination(guide.silo))}/${guide.slug}`;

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
