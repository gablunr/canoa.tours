export const guideIntents = [
	{ id: 'planificar', label: 'Planificar', title: 'Planifica tu viaje' },
	{ id: 'comparar', label: 'Comparar', title: 'Compara excursiones' },
	{ id: 'descubrir', label: 'Descubrir', title: 'Descubre los destinos' },
	{ id: 'preparar', label: 'Preparar', title: 'Prepara tu salida' },
] as const;

export type GuideIntent = (typeof guideIntents)[number]['id'];

const originalIntents = new Map<string, GuideIntent>([
	['cuantas-excursiones-hacer-en-punta-cana', 'planificar'],
	['isla-saona-o-isla-catalina', 'comparar'],
	['snorkel-o-buceo-en-isla-catalina', 'comparar'],
	['como-es-un-dia-en-samana', 'descubrir'],
	['que-ver-en-la-zona-colonial', 'descubrir'],
	['que-llevar-a-isla-saona', 'preparar'],
	['que-ropa-llevar-a-los-buggies', 'preparar'],
	['que-saber-antes-de-ir-a-coco-bongo', 'preparar'],
]);

export function guideIntentFor(slug: string, intent?: string | null): GuideIntent {
	return guideIntents.find(({ id }) => id === intent)?.id ?? originalIntents.get(slug) ?? 'planificar';
}

export function guideSearchKey(value: string) {
	return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function matchesGuide(key: string, query: string) {
	return guideSearchKey(query).split(' ').every(word => key.includes(word));
}

export function intentFromHash(hash: string): GuideIntent | undefined {
	if (hash === '#planear-el-viaje') return 'planificar';
	if (hash === '#elegir') return 'comparar';
	return guideIntents.find(({ id }) => hash === '#' + id)?.id;
}
