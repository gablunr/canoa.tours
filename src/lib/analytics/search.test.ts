import { describe, expect, it } from 'vitest';
import { searchPoints, summarizeSearch } from './search';

describe('Resultados de Google', () => {
	it('pondera las posiciones por impresiones', () => {
		expect(summarizeSearch([{ impressions: 9, clicks: 1, position: 2 }, { impressions: 1, clicks: 0, position: 12 }])).toEqual({ position:3, clicks:1, impressions:10 });
		expect(summarizeSearch([]).position).toBeNull();
	});
	it('conserva los días sin búsquedas y el último intervalo incompleto', () => {
		const rows = searchPoints({from:'2026-01-01', to:'2026-12-31', dates:[{date:'2026-12-31',clicks:4,impressions:8,position:2}], pages:[], queries:[]});
		expect(rows).toHaveLength(13);
		expect(rows[0].value).toBe(0);
		expect(rows.at(-1)?.value).toBe(4);
	});
});
