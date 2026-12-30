import { getImage } from 'astro:assets';
import saona from '../../../assets/images/islas/saona.jpg';
import { guideIntentFor, guideIntents, guideSearchKey, type GuideIntent } from '../../../data/guides/intents';
import { islandGuideDate, islandGuideHref, islandGuideReadingMinutes, islandGuideSlug, islandGuideTitle } from '../../../data/guides/island-route';
import type { SupabaseClient } from '@supabase/supabase-js';
import palmBeachImage from '../../../assets/images/home/caribbean-palm-beach.jpg';
import type { Guide, GuideSilo } from '../../../data/guides/guides';
import { routes } from '../../../data/site/routes';
import { destinationHref, destinationImage, destinations } from '../../../data/tours/destinations';
import { tourDetails } from '../../../data/tours/tours';
import type { SiteImage } from '../../../lib/images';
import { storedArray, type StoredGuideSection } from '../../../lib/guides/render-guide-content';
import type { QuestionAndAnswer } from '../../../lib/seo/structured-data';
import type { Database } from '../../../lib/supabase/database.types';
import { publicMediaUrl, remoteImage } from '../../../lib/supabase/media';
import { accentInsensitivePattern } from '../../../lib/search-text';

export type GuideStatus = 'draft' | 'published';

export interface GuideListItem {
	id: string;
	status: GuideStatus;
	title: string;
	path: string;
	siloLabel: string;
	intent: GuideIntent;
	readOnly?: boolean;
	imageUrl: string | null;
	featured: boolean;
	readingMinutes: number | null;
	updatedAt: string;
	publishedAt: string | null;
}

export interface EditableGuide {
	id: string;
	status: GuideStatus;
	title: string;
	slug: string;
	silo: GuideSilo;
	intent: GuideIntent;
	description: string;
	imagePath: string | null;
	imageUrl: string | null;
	imageAlt: string;
	readingMinutes: number | null;
	featured: boolean;
	answer: string;
	sections: StoredGuideSection[];
	faqs: QuestionAndAnswer[];
	tourProductKey: string | null;
	tourNote: string;
	publishedAt: string | null;
	updatedAt: string;
}

type Supabase = SupabaseClient<Database>;

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const guideIntentOptions = guideIntents.map(({ id, title }) => ({ value: id, label: title }));

export const guideSiloOptions: { value: GuideSilo; label: string }[] = [
	{ value: 'general', label: 'General' },
	...destinations.map((destination) => ({ value: destination.id, label: destination.name })),
];

const findSilo = (silo: string): GuideSilo => guideSiloOptions.find((option) => option.value === silo)?.value ?? 'general';

export const guideSiloLabel = (silo: string) => guideSiloOptions.find((option) => option.value === silo)?.label ?? 'General';

export function guidePathPrefix(silo: string) {
	const destination = destinations.find((candidate) => candidate.id === silo);
	return destination ? `${destinationHref(destination)}/` : `${routes.guides}/`;
}

export const guidePathPrefixes: Record<string, string> = Object.fromEntries(guideSiloOptions.map((option) => [option.value, guidePathPrefix(option.value)]));

export const tourSlugsBySilo: Record<string, string[]> = Object.fromEntries(
	destinations.map((destination) => [destination.id, tourDetails.filter((details) => details.destination.id === destination.id).map((details) => details.tour.slug)]),
);

const searchTerm = (query: string) => query.replace(/[%_*,()"\\]/g, ' ').replace(/\s+/g, ' ').trim();

const titleOrSlugMatches = (term: string) => {
	const pattern = accentInsensitivePattern(term);
	return `title.imatch."${pattern}",slug.imatch."${pattern}"`;
};

const matchesIslandGuide = (term: string) => [islandGuideSlug, islandGuideTitle].some((value) => guideSearchKey(value).includes(guideSearchKey(term)));

export async function loadGuideCounts(supabase: Supabase, query: string): Promise<Record<GuideStatus, number>> {
	const term = searchTerm(query);
	const countFor = async (status: GuideStatus) => {
		let request = supabase.from('guides').select('id', { count: 'exact', head: true }).eq('locale', 'es').eq('status', status);
		if (term) request = request.or(titleOrSlugMatches(term));
		const { count, error } = await request;
		if (error) throw error;
		return count ?? 0;
	};
	const [draft, published] = await Promise.all([countFor('draft'), countFor('published')]);
	return { draft, published: published + Number(matchesIslandGuide(term)) };
}

export async function loadGuideList(supabase: Supabase, status: GuideStatus, query: string, rangeStart: number, pageSize: number): Promise<GuideListItem[]> {
	const term = searchTerm(query);
	const includeIslandGuide = status === 'published' && matchesIslandGuide(term);
	const offset = Number(includeIslandGuide);
	const firstPage = includeIslandGuide && rangeStart === 0;
	const columns = 'id, status, title, slug, silo, image_path, featured, reading_minutes, updated_at, published_at';
	const loadRows = (legacy = false) => {
		const guides = supabase.from('guides');
		let request = (legacy ? guides.select(columns) : guides.select(`${columns}, search_intent`))
			.eq('locale', 'es')
			.eq('status', status);
		if (term) request = request.or(titleOrSlugMatches(term));
		return request.order(status === 'published' ? 'published_at' : 'updated_at', { ascending: false })
			.range(Math.max(0, rangeStart - offset), rangeStart + pageSize - 1 - offset);
	};
	const result = await loadRows();
	const { data, error } = result.error?.code === '42703' || result.error?.code === 'PGRST204' ? await loadRows(true) : result;
	if (error) throw error;
	const items = data.map<GuideListItem>((row) => {
		const intent = 'search_intent' in row && typeof row.search_intent === 'string' ? row.search_intent : null;
		return {
			id: row.id,
			status: row.status,
			title: row.title,
			path: `${guidePathPrefix(row.silo)}${row.slug}`,
			siloLabel: guideSiloLabel(row.silo),
			intent: guideIntentFor(row.slug, intent),
			imageUrl: row.image_path ? publicMediaUrl(row.image_path) : null,
			featured: Boolean(intent && row.featured),
			readingMinutes: row.reading_minutes,
			updatedAt: row.updated_at,
			publishedAt: row.published_at,
		};
	});
	if (firstPage) {
		const image = await getImage({ src: saona, width: 256, format: 'webp' });
		let featured = !items.some((guide) => guide.featured);
		if (!result.error && featured && (term || items.length === pageSize - 1)) {
			const { count, error } = await supabase.from('guides').select('id', { count: 'exact', head: true })
				.eq('locale', 'es').eq('status', 'published').eq('featured', true).not('search_intent', 'is', null);
			if (error) throw error;
			featured = count === 0;
		}
		items.unshift({
			id: islandGuideSlug,
			status: 'published',
			title: islandGuideTitle,
			path: islandGuideHref,
			siloLabel: guideSiloLabel('general'),
			intent: guideIntentFor(islandGuideSlug),
			readOnly: true,
			imageUrl: image.src,
			featured,
			readingMinutes: islandGuideReadingMinutes,
			updatedAt: islandGuideDate.toISOString(),
			publishedAt: islandGuideDate.toISOString(),
		});
	}
	return items;
}

export async function loadEditableGuide(supabase: Supabase, id: string | undefined): Promise<EditableGuide | null> {
	if (!id || !uuidPattern.test(id)) return null;

	const { data, error } = await supabase
		.from('guides')
		.select('*, product:products(key)')
		.eq('id', id)
		.maybeSingle();
	if (error) throw error;
	if (!data) return null;

	return {
		id: data.id,
		status: data.status,
		title: data.title,
		slug: data.slug,
		silo: findSilo(data.silo),
		intent: guideIntentFor(data.slug, data.search_intent),
		description: data.description,
		imagePath: data.image_path,
		imageUrl: data.image_path ? publicMediaUrl(data.image_path) : null,
		imageAlt: data.image_alt ?? '',
		readingMinutes: data.reading_minutes,
		featured: Boolean(data.search_intent && data.featured),
		answer: data.answer ?? '',
		sections: storedArray<StoredGuideSection>(data.sections),
		faqs: storedArray<QuestionAndAnswer>(data.faqs),
		tourProductKey: data.product?.key ?? null,
		tourNote: data.tour_note ?? '',
		publishedAt: data.published_at,
		updatedAt: data.updated_at,
	};
}

async function previewImage(guide: EditableGuide): Promise<SiteImage> {
	const destination = destinations.find((candidate) => candidate.id === guide.silo);
	const fallback = (destination && destinationImage(destination)) ?? palmBeachImage;
	if (!guide.imageUrl) return fallback;

	try {
		return await remoteImage(guide.imageUrl);
	} catch {
		return fallback;
	}
}

export async function previewGuide(guide: EditableGuide): Promise<Guide> {
	return {
		slug: guide.slug,
		silo: guide.silo,
		intent: guide.intent,
		title: guide.title,
		description: guide.description,
		image: await previewImage(guide),
		imageAlt: guide.imageAlt,
		readingMinutes: guide.readingMinutes ?? 1,
		publishedAt: new Date(guide.publishedAt ?? guide.updatedAt),
		updatedAt: new Date(guide.updatedAt),
		featured: guide.featured,
	};
}
