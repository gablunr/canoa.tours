import type { Attribution } from './report';
import { channels, sourceName, type Channel } from './sources';

type Origin = {
	channel?: Channel | null;
	source?: string | null;
	entry?: string | null;
	campaign?: string | null;
};
type Visit = Origin & { sessions: number };
type Purchase = Origin & { bookings: number; total: number };

export function attribution(visits: Visit[], sales: Purchase[]) {
	function group(label: (row: Origin) => string) {
		const rows = new Map<string, Attribution>();
		function get(item: Origin) {
			const name = item.channel ? label(item) : 'Sin atribución';
			if (!rows.has(name)) rows.set(name, { label: name, sessions: 0, bookings: 0, total: 0 });
			return rows.get(name)!;
		}
		for (const visit of visits) {
			if (visit.sessions) get(visit).sessions += visit.sessions;
		}
		for (const sale of sales) {
			if (!sale.bookings) continue;
			const row = get(sale);
			row.bookings += sale.bookings;
			row.total = Math.round((row.total + sale.total) * 100) / 100;
		}
		return [...rows.values()].sort((a, b) => b.sessions - a.sessions || b.bookings - a.bookings);
	}
	return {
		channels: group((row) => row.channel ? channels[row.channel] : 'Sin atribución'),
		sources: group((row) => sourceName(row.source, row.channel)),
		landings: group((row) => row.entry === '/' ? 'Inicio' : row.entry || 'Entrada desconocida'),
		promotions: group((row) => row.campaign || 'Sin campaña'),
	};
}

const countries = new Intl.DisplayNames('es', { type: 'region' });
export function countryOptions(items: { country?: string | null; sessions: number }[]) {
	const counts = new Map<string, number>();
	for (const { country, sessions } of items) {
		if (country && /^[A-Z]{2}$/.test(country)) counts.set(country, sessions + (counts.get(country) ?? 0));
	}
	return [...counts].filter(([, value]) => value >= 3).map(([code]) => ({ code, name: countries.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}
