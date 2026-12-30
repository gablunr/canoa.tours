import type { APIRoute } from 'astro';
import { VERCEL_DEPLOY_HOOK_URL } from 'astro:env/server';
import { isAuthorizedCron, localDate, unauthorizedCronResponse } from '../../../lib/cron';
import { triggerRebuild } from '../../../lib/deploy-hook';
import { currentBuildStartedAt } from '../../../lib/manage/site-status';
import { supabaseAdmin } from '../../../lib/supabase/admin';
import { whaleCalendar } from '../../../lib/tours/whale-calendar';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
	if (!isAuthorizedCron(request)) return unauthorizedCronResponse();

	const { data, error } = await supabaseAdmin.from('products')
		.select('prices:product_prices(passenger_type, amount, min_age, max_age, valid_from, valid_to)')
		.eq('key', 'samana/3-maravillas').eq('status', 'active').maybeSingle();
	if (error) return Response.json({ error: 'query_failed' }, { status: 500 });

	const { lastChange } = whaleCalendar(data?.prices ?? [], localDate());
	if (!lastChange || lastChange <= localDate(0, new Date(currentBuildStartedAt()))) return Response.json({ requested: false });
	if (!VERCEL_DEPLOY_HOOK_URL) return Response.json({ error: 'missing_deploy_hook' }, { status: 503 });

	const requested = await triggerRebuild('Cambio de temporada de ballenas en Samaná', null);
	if (!requested) return Response.json({ error: 'deploy_request_failed' }, { status: 502 });
	return Response.json({ requested: true, lastChange });
};
