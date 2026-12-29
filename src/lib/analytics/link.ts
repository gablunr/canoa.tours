import { CANOA_ANALYTICS_ENABLED } from 'astro:env/server';
import { supabaseAdmin } from '../supabase/admin';
import { diagnostics } from './ingest';

export const acceptsAttribution = () => !import.meta.env.DEV && CANOA_ANALYTICS_ENABLED === true;

export async function attributeBooking(session: string | undefined, booking: string, tour: string) {
	if (!session || !acceptsAttribution()) return;
	try {
		const { error } = await supabaseAdmin.rpc('analytics_link', {
			p_session: session,
			p_booking: booking,
			p_tour: tour,
		}).abortSignal(AbortSignal.timeout(500));
		if (error) diagnostics.failures++;
	} catch {
		diagnostics.failures++;
	}
}
