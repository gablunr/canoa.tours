import { CANOA_ANALYTICS_ENABLED } from 'astro:env/server';
import type { APIRoute } from 'astro';
import { isAuthorizedCron, unauthorizedCronResponse } from '../../../lib/cron';
import { supabaseAdmin } from '../../../lib/supabase/admin';

export const prerender = false;

export const GET: APIRoute = async ({ request, url }) => {
	if (!isAuthorizedCron(request)) return unauthorizedCronResponse();
	const check = url.searchParams.get('check') === '1';
	if (check && !CANOA_ANALYTICS_ENABLED) return new Response(null, { status: 403 });
	const headers = { 'Cache-Control': 'private, no-store' };
	try {
		const { error } = await supabaseAdmin.rpc(check ? 'analytics_check' : 'analytics_maintain').abortSignal(AbortSignal.timeout(30000));
		if (!check && !error) {
			const { maintainIncidents } = await import('../../../lib/incidents/service');
			await maintainIncidents();
		}
		return Response.json({ ok: !error }, { status: error ? 503 : 200, headers });
	} catch {
		return Response.json({ ok: false }, { status: 503, headers });
	}
};
