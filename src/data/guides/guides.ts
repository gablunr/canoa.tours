import { fiestaGuideSlug } from './fiesta';
import { samanaGuideSlug } from './samana';
import { planningSlug, buggyGuideSlug } from './planning';
import { catalinaContentDate } from '../tours/catalina';
import { fiestaContentDate } from '../tours/fiesta';
import { samanaContentDate } from '../tours/samana';
import { adventureContentDate } from '../tours/aventura';
import type { SiteImage } from '../../lib/images';
import { latestDate } from '../../lib/format';
import { publishedGuideRows } from '../../lib/guides/published-guides';
import { destinationHref, destinations, findDestination, type DestinationId } from '../tours/destinations';
import { santoContentDate } from '../tours/santo-domingo';
import { needsZonaColonialUpdate, zonaColonialSlug } from './zona-colonial';
import { saonaContentDate } from '../tours/saona';
import { routes } from '../site/routes';

export type GuideSilo = DestinationId | 'general';

export interface Guide {
	slug: string;
	silo: GuideSilo;
	title: string;
	seoTitle?: string;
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
	'Organiza tus días en Punta Cana, compara rutas y prepara la mochila. Consulta los días de salida y qué llevar en cada salida.';

const siloIds = new Set<string>(['general', ...destinations.map((destination) => destination.id)]);
const isGuideSilo = (silo: string): silo is GuideSilo => siloIds.has(silo);

const editorialUpdates = new Map([
	[samanaGuideSlug, samanaContentDate],
	[fiestaGuideSlug, fiestaContentDate],
	['snorkel-o-buceo-en-isla-catalina', catalinaContentDate],
	[planningSlug, adventureContentDate],
	[buggyGuideSlug, adventureContentDate],
	['que-llevar-a-isla-saona', saonaContentDate],
	[zonaColonialSlug, santoContentDate],
]);

const copy: Record<string, Partial<Pick<Guide, 'title' | 'seoTitle' | 'description' | 'readingMinutes'>>> = {
	[samanaGuideSlug]: {
		title: 'Un día en Samaná desde Punta Cana, El Limón o 3 Maravillas',
		seoTitle: '¿Vale la pena ir a Samaná desde Punta Cana?',
		description: 'Compara las dos rutas en barco a Cayo Levantado. Elige entre la cascada El Limón y Montaña Redonda con Playa Esmeralda o ballenas en temporada.',
		readingMinutes: 4,
	},
	[fiestaGuideSlug]: {
		title: 'Qué llevar a Coco Bongo Punta Cana y a qué hora llegar',
		seoTitle: 'Coco Bongo Punta Cana, horarios, ropa y documentos',
		description: 'Antes de salir de fiesta en Punta Cana, revisa qué ropa y documento llevar a Coco Bongo, qué incluye tu entrada y cómo volver al hotel.',
		readingMinutes: 3,
	},
	'snorkel-o-buceo-en-isla-catalina': {
		description: 'Compara snorkel, bautismo y buceo certificado en Isla Catalina. Qué ves en cada parada, cuánto tiempo tienes en la playa y cómo organizar un grupo mixto.',
		readingMinutes: 4,
	},
	[buggyGuideSlug]: { readingMinutes: 2 },
	[planningSlug]: {
		seoTitle: 'Excursiones en Punta Cana en 5, 7 o 10 días',
		description: 'Cuántas excursiones hacer en Punta Cana en 5, 7 o 10 días. Organiza tu semana según los días de salida y la duración de cada tour.',
		readingMinutes: 4,
	},
};

export const guides: Guide[] = publishedGuideRows.flatMap((row) =>
	isGuideSilo(row.silo)
		? [
				{
					slug: row.slug,
					silo: row.silo,
					title: row.title,
					description: needsZonaColonialUpdate(row.slug, row.updatedAt)
						? 'Ruta a pie de 90 minutos por la Zona Colonial de Santo Domingo, con mapa, paradas gratuitas y excursiones desde Punta Cana.'
						: row.description,
					image: row.image,
					imageAlt: row.imageAlt,
					readingMinutes: needsZonaColonialUpdate(row.slug, row.updatedAt) ? 6 : row.readingMinutes,
					publishedAt: row.publishedAt,
					updatedAt: latestDate([row.updatedAt, editorialUpdates.get(row.slug) ?? row.updatedAt]),
					featured: row.featured,
					...((editorialUpdates.get(row.slug) ?? row.updatedAt) > row.updatedAt && copy[row.slug]),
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

export const guideReadingTime = (guide: Guide) => `${guide.readingMinutes} min de lectura`;

export const guideCountLabel = (count: number) => `${count} ${count === 1 ? 'guía' : 'guías'}`;

export const featuredGuide: Guide | undefined = guides.find((guide) => guide.slug === planningSlug) ?? guides.find((guide) => guide.featured) ?? guides[0];

const siloOrder: GuideSilo[] = ['general', ...destinations.map((destination) => destination.id)];

export const siloGuides = (silo: GuideSilo) => guides.filter((guide) => guide.silo === silo);

export const guideGroups: GuideGroup[] = siloOrder.flatMap((silo) => {
	const groupGuides = siloGuides(silo);
	return groupGuides.length > 0 ? [{ silo, ...siloDetails(silo), guides: groupGuides }] : [];
});

export const guideSiloHref = (silo: GuideSilo) => (silo === 'general' ? routes.guides : destinationHref(findDestination(silo)));

export const siblingGuides = (guide: Guide) => guides.filter((candidate) => candidate.silo === guide.silo && candidate.slug !== guide.slug);
