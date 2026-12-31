import { expect, it, vi } from 'vitest';
import type { TourDetails } from '../../data/tours/tours';
import { renderGuideContent } from './render-guide-content';

vi.mock('../../data/tours/tours', () => ({
	tourDetails: ['clasica', 'vip'].map((slug, index) => ({
		productKey: 'santo-domingo/' + slug, destination: { id: 'santo-domingo' }, tour: { slug },
		price: [79, 109][index], deposit: [17, 22][index], days: ['monday'], pickupFees: { bavaro: 0 },
		pickupFrom: '06:00', pickupTo: '07:00', returnAt: '19:00',
	})),
	tourDetailsHref: (tour: TourDetails) => '/' + tour.productKey,
	pickupSummary: () => 'Recogida incluida',
	durationLabel: () => 'Día completo',
}));

it('resuelve reservas, encabezados, tablas, listas y preguntas sin introducir HTML en el texto plano', () => {
	const classic = '{{tour:santo-domingo/clasica:price}}';
	const vip = '{{tour:santo-domingo/vip:price}}';
	const link = '[Clásica]({{tour:santo-domingo/clasica:href}})';
	const content = renderGuideContent({
		answer: link + ' desde **' + classic + '**',
		sections: [{
			title: 'Duración de {{catalog:santoDuration}}',
			blocks: [
				{ type: 'list', items: [link + '{{br}}**' + classic + '**', '[VIP]({{tour:santo-domingo/vip:href}})'] },
				{ type: 'table', head: [classic, vip], rows: [['{{tour:santo-domingo/clasica:deposit}}', '{{tour:santo-domingo/vip:deposit}}']] },
				{ type: 'paragraph', text: '{{tour:santo-domingo/vip:pickupSummary}}. [Zonas]({{pickupZonesHref}})' },
			],
		}],
		faqs: [{ question: '¿Cuánto cuesta?', answer: '**' + vip + '**' }],
		tourProductKey: 'santo-domingo/vip', tourNote: 'Desde ' + vip,
	});
	expect(content.answer).toBe('Clásica desde US$79');
	expect(content.sections[0]).toEqual({
		title: 'Duración de 12–13 h',
		blocks: [
			{ type: 'list', items: ['<a href="/santo-domingo/clasica">Clásica</a><br><strong>US$79</strong>', '<a href="/santo-domingo/vip">VIP</a>'] },
			{ type: 'table', head: ['US$79', 'US$109'], rows: [['US$17', 'US$22']] },
			{ type: 'paragraph', html: 'Recogida incluida. <a href="/zonas-de-recogida">Zonas</a>' },
		],
	});
	expect(content.faqs[0].answer).toBe('US$109');
	expect(content.tour).toEqual({ destinationId: 'santo-domingo', tourSlug: 'vip', note: 'Desde US$109' });
});

it('mantiene el orden de las filas y omite la reserva de un producto retirado', () => {
	const rows = [['Macao', 'Toalla'], ['Predator', 'Bañador'], ['Benerito', 'Pañuelo']];
	const result = renderGuideContent({
		answer: '', sections: [{ title: 'Equipo', blocks: [
			{ type: 'list', items: ['Gafas', 'Calzado'] },
			{ type: 'table', head: ['Ruta', 'Equipo'], rows },
		] }], faqs: [], tourProductKey: 'aventura/buggies', tourNote: 'Reservar',
	});
	expect(result.sections[0].blocks[0].type).toBe('list');
	expect(result.sections[0].blocks[1]).toMatchObject({ rows });
	expect(result.tour).toBeUndefined();
});

it('conserva el texto al retirar una guía o un producto sin publicar enlaces rotos', () => {
	const result = renderGuideContent({
		answer: 'Dos opciones', sections: [{ title: 'Rutas', blocks: [
			{ type: 'paragraph', text: '[Guía](/guias/retirada) o [Ruta](/guias/ruta#inicio)' },
			{ type: 'paragraph', text: '[Safari]({{tour:aventura/safari:href}}) {{tour:aventura/safari:price}}' },
		] }], faqs: [], tourProductKey: null, tourNote: null,
	}, new Set(['/guias/ruta']));
	expect(result.sections[0].blocks).toEqual([
		{ type: 'paragraph', html: 'Guía o <a href="/guias/ruta#inicio">Ruta</a>' },
		{ type: 'paragraph', html: 'Safari Consultar disponibilidad' },
	]);
});
