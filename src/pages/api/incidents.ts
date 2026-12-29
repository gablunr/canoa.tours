import { createHmac, randomBytes } from 'node:crypto';
import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { analyticsCatalog, enabled } from '../../lib/analytics/runtime';
import { deviceOf, limiter, readBatch } from '../../lib/analytics/ingest';

export const prerender = false;
const permit = limiter();
const salt = randomBytes(32);
const schema = z.strictObject({ category: z.enum(['javascript', 'promise']), path: z.string().max(200) });
const reply = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export const POST: APIRoute = async ({ request, url, locals, clientAddress }) => {
	const headers = request.headers;
	if (!enabled || url.origin !== 'https://canoa.tours' || headers.get('origin') !== url.origin) return reply(403);
	if (headers.get('x-canoa-analytics') !== '1' || (headers.has('sec-fetch-site') && headers.get('sec-fetch-site') !== 'same-origin')) return reply(403);
	if (headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return reply(415);
	const agent = headers.get('user-agent') ?? '';
	if (locals.analyticsAudience !== 'visitor' || /bot\b|crawl|spider|lighthouse|headlesschrome|pagespeed|prerender|facebookexternalhit/i.test(agent)) return reply(204);
	try {
		if (!permit(createHmac('sha256', salt).update(clientAddress).digest('hex'))) return reply(429);
		const input = schema.safeParse(await readBatch(request));
		if (!input.success || !(await analyticsCatalog()).pages.has(input.data.path)) return reply(400);
		const { recordIncident } = await import('../../lib/incidents/service');
		const recorded = await recordIncident(input.data.category, input.data.path, deviceOf(agent));
		return reply(recorded ? 204 : 503);
	} catch {
		return reply(503);
	}
};
