import { describe, expect, it } from 'vitest';
import { canOpenSection, menuForRole, panelHomeHref } from './sections';

describe('Acceso a Analíticas', () => {
	it.each(['admin', 'operations'] as const)('muestra Analíticas solo en Marketing para %s y mantiene Resumen como inicio', (role) => {
		expect(canOpenSection(role, 'analytics')).toBe(true);
		const { links, groups } = menuForRole(role);
		expect(links.some(({ id }) => id === 'analytics')).toBe(false);
		expect(groups.find(({ id }) => id === 'marketing')?.sections[0]).toMatchObject({ id: 'analytics', href: '/manage/analytics' });
		expect(panelHomeHref(role)).toBe('/manage');
	});

	it.each(['editor', null] as const)('deniega el acceso a %s y oculta el enlace', (role) => {
		expect(canOpenSection(role, 'analytics')).toBe(false);
		const { links, groups } = menuForRole(role);
		expect([...links, ...groups.flatMap(({ sections }) => sections)].some(({ id }) => id === 'analytics')).toBe(false);
	});
});
