import { describe, expect, it } from 'vitest';
import { change, currentDimension, currentSection, linkTo, localTime, percent, ratio, vitalStatus, vitalValue } from './display';

describe('presentación de las analíticas', () => {
	it('valida la pestaña y limita los filtros al informe correspondiente', () => {
		expect(currentDimension('guides')).toBe('guides');
		expect(linkTo('acquisition', 30, { group: 'guides' })).toBe('/manage/analytics?tab=acquisition&range=30&group=guides');
		expect(currentSection('funnel')).toBe('funnel');
		expect(currentSection('constructor')).toBe('overview');
		expect(currentSection(null)).toBe('overview');
		const filters = { path: '/isla-saona/privada', device: 'mobile' };
		expect(linkTo('live', 7, filters)).toBe('/manage/analytics?tab=live&range=7');
		expect(linkTo('performance', 30, filters)).toBe('/manage/analytics?tab=performance&range=30&path=%2Fisla-saona%2Fprivada&device=mobile');
	});

	it('conserva los filtros comerciales al cambiar de vista sin trasladarlos a las incidencias', () => {
		const filters = { scope: '/isla-saona', channel: 'search', country: 'ES', device: 'mobile' };
		const selection = { custom: true, from: '2026-03-01', to: '2026-03-15', filters };
		const url = new URL(linkTo('acquisition', 15, { ...selection, group: 'sources' }), 'https://canoa.tours');
		expect(Object.fromEntries(url.searchParams)).toMatchObject({ from: selection.from, to: selection.to, group: 'sources', ...filters });
		expect(linkTo('incidents', 90, selection)).toBe('/manage/analytics?tab=incidents&range=90');
		expect(linkTo('performance', 365, selection)).toBe('/manage/analytics?tab=performance&range=30&device=mobile');
	});

	it('distingue la ausencia de cobertura y cuenta las sesiones convertidas', () => {
		expect(ratio(0, 0)).toBe('—');
		expect(percent(0, 0)).toBe('—');
		expect(percent(0, 10)).toMatch(/^0\s?%$/);
		expect(percent(2, 10)).toMatch(/^20\s?%$/);
		expect(localTime(null)).toBe('Sin registro');
		expect(localTime('2027-01-01T01:00:00Z')).toContain('31 dic');
	});

	it('calcula diferencias entre periodos cerrados sin inventar porcentajes desde cero', () => {
		expect(change(4, 0)).toBe('+4');
		expect(change(0, 0)).toBe('Sin cambios');
		expect(change(6, 4)).toMatch(/^\+50\s?%$/);
	});

	it('evalúa solo las métricas principales con muestras suficientes', () => {
		expect(vitalStatus('INP', null, 0).text).toBe('Sin mediciones');
		expect(vitalStatus('LCP', 2000, 29).meets).toBeNull();
		expect(vitalStatus('LCP', 2500, 30).meets).toBe(true);
		expect(vitalStatus('INP', 200, 30).meets).toBe(true);
		expect(vitalStatus('INP', 201, 30).meets).toBe(false);
		expect(vitalStatus('CLS', 0, 31).meets).toBe(true);
		expect(vitalStatus('CLS', 0.101, 31).meets).toBe(false);
		expect(vitalStatus('FCP', 1800, 30).meets).toBeNull();
		expect(vitalValue('CLS', 0)).toBe('0');
		expect(vitalValue('LCP', 2501)).toBe('2,501 s');
	});
});
