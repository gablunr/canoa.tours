import { expect, it, vi } from 'vitest';
import { guideNavLink, guideParagraph } from './kit';

const published = vi.hoisted(() => new Map<string, string>());
vi.mock('../guides/guides', () => ({ publishedPath: (slug: string) => published.get(slug) }));
vi.mock('../tours/destinations', () => ({}));
vi.mock('../tours/tours', () => ({}));
vi.mock('../site/navigation', () => ({}));

it('usa la ruta de la guía publicada y omite tanto el párrafo como el enlace de preguntas al retirarla', () => {
	const slug = 'isla-saona-o-isla-catalina';
	const href = '/guias/' + slug;
	const label = 'Compara las dos islas';
	published.set(slug, href);
	expect(guideNavLink(slug, label)).toEqual({ href, label });
	expect(guideParagraph(slug, label)).toEqual([{ type: 'paragraph', html: `<a href="${href}">${label}</a>` }]);
	published.delete(slug);
	expect(guideNavLink(slug, label)).toBeUndefined();
	expect(guideParagraph(slug, label)).toEqual([]);
});
