import { z } from 'astro/zod';
import { eventNames, vitalNames, reasons, type AnalyticsEvent } from './events';
import type { Catalog } from './catalog';
import { acquisitionChannel, campaignSource } from './sources';
import type { Device } from './report';

export const campaignCode = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);
const path = z.string().max(200).regex(/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)?)?$/);
const event = z.strictObject({
	id: z.uuid(),
	at: z.iso.datetime(),
	name: z.enum(eventNames),
	path,
	tour: path.optional(),
	referrer: z.string().max(253).regex(/^(?:[a-z0-9-]{1,63}\.)+[a-z]{2,24}$/).optional(),
	source: z.string().max(64).transform(campaignSource).pipe(campaignCode).optional(),
	medium: campaignCode.optional(),
	campaign: campaignCode.optional(),
	metric: z.enum(vitalNames).optional(),
	value: z.number().min(0).max(3600000).optional(),
	reason: z.enum(reasons).optional(),
});

const batch = z.strictObject({ session: z.uuid(), events: z.array(event).min(1).max(16) });
const steps = new Set(['date_selected', 'details_step', 'details_completed', 'payment_step', 'payment_ready', 'payment_submitted', 'checkout_error']);

function allowed(e: AnalyticsEvent, catalog: Catalog, now: number) {
	const age = now - Date.parse(e.at);
	if (!Number.isFinite(age) || age < -120000 || age > 1800000 || !catalog.pages.has(e.path)) return false;
	if (e.tour && !catalog.tours.has(e.tour)) return false;
	if (e.name !== 'tour_selected' && e.tour && e.tour !== e.path) return false;
	if (e.name === 'web_vital') return !!e.metric && e.value !== undefined && !e.reason;
	if (e.metric || e.value !== undefined) return false;
	if (e.name === 'tour_selected') return !!e.tour && ((e.reason === 'comparison' && catalog.comparisons.has(e.path)) || e.reason === 'link');
	if (e.name === 'checkout_error' && !e.reason) return false;
	if (e.reason && (e.name !== 'checkout_error' || e.reason === 'comparison' || e.reason === 'link')) return false;
	if (steps.has(e.name)) return catalog.tours.has(e.path);
	if (e.name.startsWith('comparison_')) return catalog.comparisons.has(e.path);
	return true;
}

export function deviceOf(userAgent: string): Device {
	if (/ipad|tablet|android(?!.*mobile)/i.test(userAgent)) return 'tablet';
	return /mobile|iphone|ipod/i.test(userAgent) ? 'mobile' : 'desktop';
}

export function parseBatch(body: unknown, catalog: Catalog, headers: Headers, now = Date.now()) {
	const result = batch.safeParse(body);
	if (!result.success || !result.data.events.every((e) => allowed(e, catalog, now))) return null;
	const device = deviceOf(headers.get('user-agent') ?? '');
	const region = headers.get('x-vercel-ip-country');
	const country = region && /^[A-Z]{2}$/.test(region) ? region : undefined;
	return {
		session: result.data.session,
		events: result.data.events.map(({ source, medium, ...rest }) => ({
			...rest, device, country, source: source?.toLowerCase(), channel: acquisitionChannel({ ...rest, source, medium }),
			tour: rest.tour ?? (catalog.tours.has(rest.path) ? rest.path : undefined),
		})),
	};
}

export const diagnostics = { rejected: 0, failures: 0 };

const maxBytes = 12 * 1024;
export async function readBatch(request: Request): Promise<unknown> {
	if (Number(request.headers.get('content-length')) > maxBytes) return null;
	const reader = request.body?.getReader();
	if (!reader) return null;
	const data = new Uint8Array(maxBytes);
	let length = 0;
	try {
		for (;;) {
			const { value, done } = await reader.read();
			if (done) break;
			if (length + value.length > maxBytes) {
				void reader.cancel().catch(() => undefined);
				return null;
			}
			data.set(value, length);
			length += value.length;
		}
		return JSON.parse(new TextDecoder().decode(data.subarray(0, length)));
	} catch {
		return null;
	} finally {
		reader.releaseLock();
	}
}

export function limiter() {
	const clients = new Map<string, number>();
	let window = 0;
	let total = 0;
	return (key: string, now = Date.now()) => {
		const minute = Math.floor(now / 60000);
		if (minute !== window) {
			clients.clear();
			window = minute;
			total = 0;
		}
		const used = clients.get(key) ?? 0;
		if (used >= 80 || total >= 1200) return false;
		clients.set(key, used + 1);
		total++;
		return true;
	};
}
