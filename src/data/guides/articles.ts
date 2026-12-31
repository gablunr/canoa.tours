import { readingMinutes } from './article';
import { articlePhotos } from './article-photos';
import { mar } from './mar';
import { rutas } from './rutas';
import { viajeros } from './viajeros';
import type { Guide } from './guides';

export const articles = [...mar, ...rutas, ...viajeros];
const publishedAt = new Date('2026-12-30T23:53:00Z');

export const articleGuides: Guide[] = articles.map(article => {
	const { slug, silo, intent, title, description } = article;
	const photos = articlePhotos[slug];
	if (!photos) throw new Error(`Faltan fotos para ${slug}`);
	return {
		slug, silo, intent, title, description, publishedAt,
		brandTitle: title.length <= 46,
		readingMinutes: readingMinutes(article),
		image: photos.cover.src,
		imageAlt: photos.cover.alt,
	};
});
