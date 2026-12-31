import type { Guide } from './guides';

export function relatedGuides<T extends Pick<Guide, 'slug' | 'silo' | 'intent'>>(source: T & Pick<Guide, 'related'>, available: T[]): T[] {
	const bySlug = new Map(available.map(guide => [guide.slug, guide]));
	bySlug.delete(source.slug);
	const candidates = [...bySlug.values()];
	const order = new Set([
		...(source.related ?? []),
		...candidates.filter(guide => source.silo !== 'general' && guide.silo === source.silo).map(guide => guide.slug),
		...candidates.filter(guide => guide.intent === source.intent).map(guide => guide.slug),
		...bySlug.keys(),
	]);
	const result: T[] = [];
	for (const slug of order) {
		const guide = bySlug.get(slug);
		if (guide) result.push(guide);
		if (result.length === 2) break;
	}
	return result;
}
