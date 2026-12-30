import type { Guide } from './guides';
import { islandGuideSlug as islands } from './island-route';
import { planningSlug as planning, buggyGuideSlug as buggy } from './planning';
import { fiestaGuideSlug as fiesta } from './fiesta';
import { samanaGuideSlug as samana } from './samana';
import { zonaColonialSlug as zona } from './zona-colonial';

const saona = 'que-llevar-a-isla-saona';
const catalina = 'snorkel-o-buceo-en-isla-catalina';

const nextReads: Partial<Record<string, string[]>> = {
	[islands]: [saona, catalina],
	[planning]: [buggy, fiesta],
	[catalina]: [islands, saona],
	[saona]: [islands, planning],
	[samana]: [islands, zona],
	[zona]: [samana, planning],
	[buggy]: [saona, fiesta],
	[fiesta]: [buggy, planning],
};

export function relatedGuides<T extends Pick<Guide, 'slug' | 'silo' | 'intent'>>(source: T, available: T[]): T[] {
	const bySlug = new Map(available.map(guide => [guide.slug, guide]));
	bySlug.delete(source.slug);
	const candidates = [...bySlug.values()];
	const order = new Set([
		...(nextReads[source.slug] ?? []),
		...candidates.filter(guide => source.silo !== 'general' && guide.silo === source.silo).map(guide => guide.slug),
		...candidates.filter(guide => guide.intent === source.intent).map(guide => guide.slug),
		planning,
		islands,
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
