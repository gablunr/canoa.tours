import { afterAll, describe, expect, it, vi } from 'vitest';
import type { PillarPage } from '../../data/pillars/pillar-page';
import { pillarGraph } from './pillar-schema';
import { canonicalUrl, fitsPageTitle, pageTitle, pageTitleMaxLength, siteLanguage } from './seo';
import {
	blogPostingSchema,
	danglingReferences,
	faqSchema,
	organizationReference,
	offerSchema,
	pageNodeIds,
	reference,
	webPageSchema,
	websiteSchema,
	type SchemaNode,
} from './structured-data';

vi.hoisted(() => vi.stubEnv('SITE', 'https://canoa.tours/'));
afterAll(() => vi.unstubAllEnvs());

vi.mock('astro:assets', () => ({ getImage: vi.fn() }));
vi.mock('../../data/tours/tours', () => ({
	tourDetailsHref: (details: { productKey: string }) => `/${details.productKey}`,
	tourPhoto: () => undefined,
	tourSeoDescription: () => 'Excursión con recogida',
	tourOffers: (details: { price: number }, url: string) => [{ price: details.price, url }],
}));

const base = {
	name: 'Isla Saona',
	description: 'Guía de viaje',
	hasBreadcrumbs: false,
};

const referencesMissingFrom = (url: string, graph: SchemaNode[]) =>
	danglingReferences([
		{ ...organizationReference, '@type': 'TravelAgency' },
		websiteSchema(),
		{ '@id': pageNodeIds(url).primaryImage, '@type': 'ImageObject' },
		...graph,
	]);

const faqs = [{ question: '¿Dónde embarcamos?', answer: 'En Bayahibe.' }];

describe('identidad de los resultados de búsqueda', () => {
	it('usa la marca del sitio y admite títulos completos sin repetir el nombre', () => {
		const site = websiteSchema();
		expect(site).toMatchObject({ name: 'Canoa Tours', url: canonicalUrl('/') });
		expect(pageTitle('Isla Saona')).toBe('Isla Saona | Canoa Tours');
		expect(pageTitle('Opiniones sobre Canoa Tours', false)).toBe('Opiniones sobre Canoa Tours');
	});

	it('valida la longitud del título que se publica', () => {
		const full = 'a'.repeat(pageTitleMaxLength);
		expect(fitsPageTitle(full)).toBe(false);
		expect(fitsPageTitle(full, false)).toBe(true);
		expect(fitsPageTitle(full + 'a', false)).toBe(false);
	});
});

describe('entidad principal de las páginas de viaje', () => {
	it('enlaza la comparativa con la lista de excursiones y sus URLs canónicas', async () => {
		const url = canonicalUrl('/isla-saona/index.html');
		const destination = { id: 'isla-saona' };
		const page = {
			destination,
			content: { sections: [] },
			heading: 'Excursiones a Isla Saona',
			answer: 'Opciones de día completo',
			keyFacts: [],
			rows: [],
			faqs,
			tours: [
				{ destination, productKey: 'isla-saona/catamaran', title: 'Catamarán', price: 55, images: [] },
				{ destination, productKey: 'isla-saona/privada', title: 'Privada', price: 450, images: [] },
			],
		} as unknown as PillarPage;
		const { about, mainEntity, graph } = await pillarGraph(page, url);
		const collection = webPageSchema({ ...base, url, type: 'CollectionPage', about, mainEntity });

		expect(url).toBe('https://canoa.tours/isla-saona');
		expect(collection.about).toEqual(reference(`${url}#destination`));
		expect(collection.mainEntity).toEqual(reference(`${url}#itemlist`));
		expect(graph.find((node) => node['@type'] === 'ItemList')).toMatchObject({
			numberOfItems: 2,
			itemListElement: page.tours.map((tour, index) => ({
				position: index + 1,
				url: canonicalUrl(`/${tour.productKey}`),
				item: reference(`https://canoa.tours/${tour.productKey}#trip`),
			})),
		});
		expect(referencesMissingFrom(url, [collection, ...graph])).toEqual([]);
		for (const tour of page.tours) {
			const tourUrl = canonicalUrl(`/${tour.productKey}`);
			expect(graph.find((node) => node.url === tourUrl)).toMatchObject({
				'@id': pageNodeIds(tourUrl).trip,
				'@type': 'TouristTrip',
				offers: [{ url: `${tourUrl}#reservar`, price: tour.price, priceCurrency: 'USD' }],
			});
		}
	});

	it('conserva una referencia recíproca entre la guía y el artículo', () => {
		const url = canonicalUrl('/isla-saona/que-llevar-a-isla-saona/');
		const ids = pageNodeIds(url);
		const article = blogPostingSchema({
			url,
			headline: 'Qué llevar a Isla Saona',
			description: base.description,
			section: base.name,
			datePublished: new Date('2026-09-28'),
		});
		const page = webPageSchema({ ...base, url, type: 'WebPage', mainEntity: reference(ids.article) });
		expect(article).toMatchObject({ '@id': `${url}#article`, url, mainEntityOfPage: reference(ids.webPage), inLanguage: siteLanguage });
		expect(referencesMissingFrom(url, [page, article])).toEqual([]);
	});

	it('mantiene las preguntas como entidad de las páginas dedicadas a preguntas frecuentes', () => {
		const page = webPageSchema({ ...base, url: canonicalUrl('/preguntas-frecuentes'), type: 'FAQPage', mainEntity: faqSchema(faqs) });
		expect(page.mainEntity).toMatchObject([{ '@type': 'Question', acceptedAnswer: { text: 'En Bayahibe.' } }]);
	});
});

describe('ofertas con plazas por fecha', () => {
	it('enlaza el calendario sin afirmar disponibilidad para una fecha sin consultar', () => {
		const url = 'https://canoa.tours/santo-domingo/vip';
		const offer = offerSchema({ url, price: 95, checkCalendar: true, unitText: 'por persona' });
		expect(offer.priceSpecification).toMatchObject({ price: offer.price, priceCurrency: offer.priceCurrency, unitText: 'por persona' });
		expect(offer).toMatchObject({ price: 95, url: url + '#reservar', priceCurrency: 'USD' });
		expect(offer).not.toHaveProperty('availability');
	});
});
