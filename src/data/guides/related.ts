import type { Guide } from './guides';
import { islandGuideSlug as islands } from './island-route';
import { planningSlug as planning, buggyGuideSlug as buggy } from './planning';
import { fiestaGuideSlug as fiesta } from './fiesta';
import { samanaGuideSlug as samana } from './samana';
import { zonaColonialSlug as zona } from './zona-colonial';

const saona = 'que-llevar-a-isla-saona';
const catalina = 'snorkel-o-buceo-en-isla-catalina';

const vip = 'saona-vip-o-first-class';
const port = 'como-ir-a-isla-saona-desde-bayahibe';
const reef = 'la-pared-o-el-acuario-snorkel-isla-catalina';
const whales = 'temporada-de-ballenas-en-samana';
const lakes = 'que-ver-en-los-tres-ojos-desde-punta-cana';
const safari = 'safari-dominicano-o-buggies';
const party = 'coco-bongo-vs-imagine-vs-party-boat';
const speed = 'speed-boat-vs-parasailing';
const family = 'excursiones-con-ninos-en-punta-cana';
const budget = 'presupuesto-excursiones-punta-cana-en-pareja';

const nextReads: Partial<Record<string, string[]>> = {
	[islands]: [saona, catalina],
	[vip]: [port, islands],
	[port]: [saona, vip],
	[reef]: [catalina, islands],
	[whales]: [samana, planning],
	[lakes]: [zona, planning],
	[safari]: [buggy, family],
	[party]: [fiesta, budget],
	[speed]: [budget, buggy],
	[family]: [safari, planning],
	[budget]: [speed, vip],
	[planning]: [budget, family, buggy, fiesta],
	[catalina]: [reef, islands, saona],
	[saona]: [port, vip, islands, planning],
	[samana]: [whales, islands, zona],
	[zona]: [lakes, samana, planning],
	[buggy]: [safari, speed, saona, fiesta],
	[fiesta]: [party, buggy, planning],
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
