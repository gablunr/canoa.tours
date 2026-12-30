import { expect, it, vi } from 'vitest';
import { reviseZonaColonial } from './zona-colonial';

vi.mock('../tours/tours', () => ({
	tourDetails: ['clasica', 'vip'].map((slug, index) => ({
		productKey: 'santo-domingo/' + slug,
		price: 70 + index * 20,
		deposit: 17 + index * 5,
		days: ['saturday'],
	})),
	tourDetailsHref: ({ productKey }: { productKey: string }) => '/' + productKey,
	scheduleWhen: () => 'los sábados',
}));

vi.mock('../tours/destinations', () => ({ destinationHref: () => '/santo-domingo' }));

it('mantiene el orden del paseo, enlaza ambas reservas y toma los anticipos de cada ficha', () => {
	const titles = ['Qué ver en la Zona Colonial, calle a calle', 'Qué entra en la Clásica y qué suma la VIP'];
	const guide = reviseZonaColonial({ answer: '', sections: titles.map(title => ({ title, blocks: [] })), faqs: [] });
	const [route, comparison] = guide.sections;
	const stops = route.blocks.slice(1, 5).map(block => block.type === 'paragraph' && block.html.match(/<strong>(.*?)<\/strong>/)?.[1]);
	expect(stops).toEqual(['Plaza de España.', 'Calle Las Damas.', 'Parque Colón y Catedral Primada.', 'Calle El Conde.']);
	const links = comparison.blocks.flatMap(block => block.type === 'paragraph' ? [...block.html.matchAll(/href="([^"]+)"/g)].map(match => match[1]) : []);
	expect(links).toEqual(['/santo-domingo', '/santo-domingo/clasica', '/santo-domingo/vip', '/santo-domingo#comparar']);
	const table = comparison.blocks.find(block => block.type === 'table');
	expect(table?.rows).toContainEqual(['Anticipo por persona', 'US$17', 'US$22']);
});
