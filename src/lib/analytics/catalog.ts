import { islandGuideHref } from '../../data/guides/island-route';
import { routes } from '../../data/site/routes';

export type Catalog = { pages: Set<string>; tours: Map<string, string>; guides: Map<string, string>; comparisons: Set<string> };

const destination = new Map([
	['aventura', 'aventura-punta-cana'],
	['fiesta', 'fiesta-punta-cana'],
	['general', 'guias'],
]);

export function buildCatalog(
	products: { destination_slug: string; translations: { slug: string; locale: string; name: string }[] }[],
	guides: { slug: string; silo: string; title?: string }[],
): Catalog {
	const titles = new Map<string, string>([[islandGuideHref, 'Isla Saona o Isla Catalina']]);
	const tours = new Map<string, string>();
	const comparisons = new Set<string>([routes.catalog, islandGuideHref]);
	for (const product of products) {
		const translation = product.translations.find((entry) => entry.locale === 'es');
		if (!translation) continue;
		comparisons.add('/' + product.destination_slug);
		tours.set('/' + product.destination_slug + '/' + translation.slug, translation.name);
	}
	const pages = new Set(['/', ...Object.values(routes), '/terminos-y-condiciones', '/aviso-de-privacidad', ...comparisons, ...tours.keys()]);
	for (const guide of guides) {
		const base = '/' + (destination.get(guide.silo) ?? guide.silo);
		if (base !== routes.guides && !comparisons.has(base)) continue;
		const path = base + '/' + guide.slug;
		pages.add(path);
		titles.set(path, guide.title || guide.slug);
	}
	return { pages, tours, comparisons, guides: titles };
}
