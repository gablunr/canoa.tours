import { waitUntil } from '@vercel/functions';
import type { ServerCategory } from './categories';

export function reportIncident(category: ServerCategory) {
	if (!import.meta.env.PROD || process.env.VERCEL_ENV !== 'production') return;
	const task = import('./service').then(({ recordIncident }) => recordIncident(category));
	waitUntil(task.catch(() => console.error('incident_reporting_failed', category)));
}

export const monitorSupabase: typeof fetch = async (input, init) => {
	const url = new URL(input instanceof Request ? input.url : input);
	if (url.pathname.startsWith('/rest/v1/rpc/incident_')) return fetch(input, init);
	try {
		const response = await fetch(input, init);
		if (response.status >= 500) reportIncident('database');
		return response;
	} catch (error) {
		reportIncident('database');
		throw error;
	}
};
