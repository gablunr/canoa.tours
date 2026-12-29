import { describe, expect, it } from 'vitest';
import { canOpenSection, menuForRole, panelHomeHref } from './sections';

describe('Acceso a Analíticas', () => {
	it.each(['admin', 'operations'] as const)('permite a %s abrir Analíticas y mantiene Resumen como inicio', (role) => {
		expect(canOpenSection(role, 'analytics')).toBe(true);
		expect(menuForRole(role).links).toContainEqual(expect.objectContaining({ id: 'analytics', href: '/manage/analytics' }));
		expect(panelHomeHref(role)).toBe('/manage');
	});

	it.each(['editor', null] as const)('deniega el acceso a %s y oculta el enlace', (role) => {
		expect(canOpenSection(role, 'analytics')).toBe(false);
		expect(menuForRole(role).links.some(({ id }) => id === 'analytics')).toBe(false);
	});
});
