import type { APIRoute } from 'astro';
import { createHmac, randomBytes } from 'node:crypto';
import { supabaseAdmin } from '../../lib/supabase/admin';
import { analyticsCatalog, enabled } from '../../lib/analytics/runtime';
import { diagnostics, limiter, parseBatch, readBatch } from '../../lib/analytics/ingest';

export const prerender = false;
const permit = limiter();
const salt = randomBytes(32);

function reply(status: number) {
	if (status >= 500) diagnostics.failures++;
	else if (status >= 400) diagnostics.rejected++;
	return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export const POST: APIRoute = async (context) => {
	const { request, url } = context;
	const origin = 'https://canoa.tours';
	if (!enabled || url.origin !== origin || request.headers.get('origin') !== origin) return reply(403);
	const headers = request.headers;
	if (headers.get('x-canoa-analytics') !== '1') return reply(403);
	if (headers.get('sec-fetch-site') && headers.get('sec-fetch-site') !== 'same-origin') return reply(403);
	if (headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return reply(415);
	if (context.locals.analyticsAudience !== 'visitor') return reply(204);
	if (/bot\b|crawl|spider|lighthouse|headlesschrome|pagespeed|prerender|facebookexternalhit/i.test(headers.get('user-agent') ?? '')) return reply(204);
	try {
		const key = createHmac('sha256', salt).update(context.clientAddress).digest('hex');
		if (!permit(key)) return reply(429);
		const body = await readBatch(request);
		if (!body) return reply(400);
		const catalog = await analyticsCatalog();
		const data = parseBatch(body, catalog, headers);
		if (!data) return reply(400);
		const { error } = await supabaseAdmin.rpc('analytics_ingest', {
			p_session: data.session,
			p_events: data.events,
		}).abortSignal(AbortSignal.timeout(3000));
		if (error) return reply(error.message === 'analytics_session_limit' ? 429 : 503);
		return reply(204);
	} catch {
		return reply(503);
	}
};
