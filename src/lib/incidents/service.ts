import { CANOA_INCIDENT_EMAIL, EMAIL_FROM, RESEND_API_KEY } from 'astro:env/server';
import { supabaseAdmin } from '../supabase/admin';
import { isCritical, type BrowserCategory, type Category, type IncidentDevice, type IncidentReport, type ServerCategory } from './categories';
import { sendAlert } from './delivery';

const recipient = CANOA_INCIDENT_EMAIL?.trim();
export const emailEnabled = !!recipient && !!RESEND_API_KEY;

type IncidentFunctions = {
	incident_record: [{ p_category: Category; p_page: string; p_device: IncidentDevice }, boolean];
	incident_report: [{ p_days: number }, IncidentReport];
	incident_delivery_failed: [{ p_category: Category }, null];
	incident_maintain: [undefined, boolean];
};

async function rpc<Name extends keyof IncidentFunctions>(name: Name, params: IncidentFunctions[Name][0]) {
	const client = supabaseAdmin as unknown as {
		rpc: (name: Name, params: IncidentFunctions[Name][0]) => {
			abortSignal(signal: AbortSignal): Promise<{ data: IncidentFunctions[Name][1]; error: unknown }>;
		};
	};
	const { data, error } = await client.rpc(name, params).abortSignal(AbortSignal.timeout(3000));
	if (error) throw new Error('incident_rpc_failed');
	return data;
}

export const loadIncidents = (days: number) => rpc('incident_report', { p_days: days });

const cooldown = new Map<Category, number>();

async function notify(category: Category) {
	if (process.env.VERCEL_ENV !== 'production' || !recipient || !emailEnabled || !isCritical(category)) return;
	const now = Date.now();
	if ((cooldown.get(category) ?? 0) > now) return;
	cooldown.set(category, now + 1800000);
	try {
		await sendAlert(category, { key: RESEND_API_KEY, from: EMAIL_FROM, to: recipient });
	} catch {
		console.error('incident_delivery_failed', category);
		await rpc('incident_delivery_failed', { p_category: category }).catch(() => undefined);
	}
}

export async function recordIncident(...[category, page, device]: [ServerCategory] | [BrowserCategory, string, Exclude<IncidentDevice, 'server'>]) {
	try {
		const claimed = await rpc('incident_record', { p_category: category, p_page: page ?? '', p_device: device ?? 'server' });
		if (claimed) await notify(category);
		return true;
	} catch {
		console.error('incident_write_failed', category);
		if (isCritical(category)) await notify('database');
		return false;
	}
}

export async function maintainIncidents() {
	const pending = await rpc('incident_maintain', undefined);
	if (pending) await recordIncident('confirmation');
}
