import type { Acquisition } from './events';

export const channels = {
	search: 'Buscadores',
	social: 'Redes sociales',
	paid: 'Publicidad',
	ai: 'Asistentes de IA',
	email: 'Correo',
	campaign: 'Otras campañas',
	referral: 'Enlaces externos',
	direct: 'Directo o sin referencia',
} as const;
export type Channel = keyof typeof channels;

export function acquisitionChannel(input: Acquisition): Channel {
	const medium = input.medium?.toLowerCase();
	const source = input.source?.toLowerCase() || input.referrer || '';
	if (medium && /^(cpc|ppc|cpm|display|paid|paid[-_]social|paid[-_]search)$/.test(medium)) return 'paid';
	if (medium === 'email' || medium === 'newsletter') return 'email';
	if (medium === 'social' || /(^|\.)(instagram|facebook|fb|tiktok|threads|linkedin|pinterest|twitter|x|youtube|whatsapp)(\.com|\.net)?$/.test(source) || source === 't.co') return 'social';
	if (/(^|\.)(chatgpt|openai|claude|perplexity|gemini.google|copilot.microsoft)(\.com|\.ai)?$/.test(source)) return 'ai';
	if (medium === 'organic' || /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|baidu)(\.(com?|org|net))?(\.[a-z]{2})?$/.test(source)) return 'search';
	return input.campaign || input.source || input.medium ? 'campaign' : input.referrer ? 'referral' : 'direct';
}

export function sourceName(value?: string | null, channel?: string | null) {
	if (!channel) return 'Sin atribución';
	if (channel === 'direct') return channels.direct;
	const source = value?.toLowerCase().replace(/^www\./, '');
	if (!source) return 'Origen desconocido';
	const search = source.match(/^(?:[\w-]+\.)*(google|yahoo|bing|duckduckgo|ecosia|baidu)(?:\.(?:com?|net|org))?(?:\.[a-z]{2})?$/);
	const name = search && channel !== 'ai'
		? search[1] === 'duckduckgo' ? 'DuckDuckGo' : search[1][0].toUpperCase() + search[1].slice(1)
		: source;
	if (channel === 'search') return name + ' orgánico';
	if (channel === 'paid') return name + ' de pago';
	return name;
}
