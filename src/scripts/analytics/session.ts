import type { Acquisition, Campaign } from '../../lib/analytics/events';
import { campaignSource } from '../../lib/analytics/sources';

export const sessionKey = 'canoa:metrics-session';
const idleLimit = 30 * 60 * 1000;
const validCode = /^[a-zA-Z0-9_-]{1,64}$/;

interface Session {
	id: string;
	last: number;
	entry: Acquisition;
	utm?: Campaign;
}

function campaign(values: Campaign = {}) {
	const result: Campaign = {};
	for (const key of ['source', 'medium', 'campaign'] as const) {
		const raw = values[key];
		if (typeof raw !== 'string') continue;
		const value = key === 'source' ? campaignSource(raw) : raw;
		if (validCode.test(value)) result[key] = value;
	}
	return Object.keys(result).length ? result : undefined;
}

function externalDomain(value: string) {
	try {
		const { protocol, hostname } = new URL(value);
		if (/^https?:$/.test(protocol) && hostname !== location.hostname && hostname.length <= 253 && /^(?:[a-z0-9-]{1,63}\.)+[a-z]{2,24}$/.test(hostname)) return hostname;
	} catch {}
	return undefined;
}

function loadSession(now: number): Session | undefined {
	try {
		const stored = JSON.parse(sessionStorage.getItem(sessionKey) ?? 'null');
		if (typeof stored?.id !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(stored.id)) return;
		if (typeof stored.last !== 'number' || now - stored.last >= idleLimit || now < stored.last) return;
		return {
			id: stored.id,
			last: stored.last,
			entry: { ...campaign(stored.entry), referrer: stored.entry?.referrer ? externalDomain('https://' + stored.entry.referrer) : undefined },
			utm: campaign(stored.utm),
		};
	} catch {
		return;
	}
}

export function visit(initial: boolean) {
	const now = Date.now();
	const stored = loadSession(now);
	const query = initial && !stored?.utm ? new URLSearchParams(location.search) : null;
	const utm = query ? campaign({
		source: query.get('utm_source') ?? undefined,
		medium: query.get('utm_medium') ?? undefined,
		campaign: query.get('utm_campaign') ?? undefined,
	}) : undefined;
	const session: Session = {
		id: stored?.id ?? crypto.randomUUID(),
		last: now,
		entry: stored?.entry ?? { ...utm, referrer: initial ? externalDomain(document.referrer) : undefined },
		utm: stored?.utm ?? utm,
	};
	sessionStorage.setItem(sessionKey, JSON.stringify(session));
	return session;
}

export function currentSession() {
	return loadSession(Date.now());
}
