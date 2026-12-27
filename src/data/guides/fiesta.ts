import { formatPrice } from '../../lib/format';
import { inlineMarkdown } from '../../lib/guides/inline-markdown';
import { destinationHref } from '../tours/destinations';
import { clockLabel, scheduleWhen, tourDetails, tourDetailsHref } from '../tours/tours';
import type { GuideContent } from './guide-content';

export const fiestaGuideSlug = 'que-saber-antes-de-ir-a-coco-bongo';

const paragraph = (text: string) => ({ type: 'paragraph' as const, html: inlineMarkdown(text) });

export function reviseFiesta(content: GuideContent): GuideContent {
	const coco = tourDetails.find((tour) => tour.productKey === 'fiesta/coco-bongo');
	const imagine = tourDetails.find((tour) => tour.productKey === 'fiesta/imagine-cave');
	const boat = tourDetails.find((tour) => tour.productKey === 'fiesta/party-boat');
	if (!coco || !imagine || !boat) return content;

	const href = tourDetailsHref(coco);
	const comparison = destinationHref(coco.destination) + '#comparar';
	const price = formatPrice(coco.price);

	return {
		answer: `Para la sesión nocturna de Coco Bongo Punta Cana necesitas tener 18 años y llevar un documento oficial vigente con foto. Guarda el boleto, ponte ropa seca y comprueba la hora de recogida para tu hotel.`,
		sections: [
			{
				title: 'Antes de salir del hotel',
				blocks: [
					{
						type: 'list',
						items: [
							'Lleva el pasaporte o tu documento de identidad vigente con foto. Si solo tienes una copia en el móvil, pregunta antes si la aceptan.',
							'Guarda el boleto en el teléfono para poder abrirlo aunque no tengas conexión.',
							'Comprueba el punto exacto de recogida. En algunos hoteles la entrada principal y la recepción quedan lejos una de otra.',
							'Acuerda con tus acompañantes dónde reunirse al salir de la sala.',
						],
					},
				],
			},
			{
				title: 'Cómo vestir para Coco Bongo Punta Cana',
				blocks: [
					paragraph('Con unos jeans o un vestido ligero y zapatillas cómodas puedes pasar la noche bailando sin tener que volver al hotel a cambiarte. Deja las chanclas y la ropa mojada de playa para el día siguiente.'),
					paragraph('En la zona general no tienes una mesa reservada donde dejar tus cosas. Lleva solo lo que puedas tener contigo en la pista. Si vas a una fiesta temática, revisa las indicaciones que acompañan a tu entrada.'),
				],
			},
			{
				title: 'A qué hora llegar y cuándo vuelves al hotel',
				blocks: [
					paragraph(`La excursión de Canoa sale ${scheduleWhen(coco.days)}. El espectáculo de Downtown Punta Cana puede cambiar de hora según la temporada. Para ver el primer número, [consúltanos con tu fecha y hotel]({{contactHref}}) antes de reservar.`),
					{
						type: 'table',
						head: ['Momento', 'Qué comprobar'],
						rows: [
							['Recogida', coco.pickupFrom && coco.pickupTo ? `Entre las ${clockLabel(coco.pickupFrom)} y las ${clockLabel(coco.pickupTo)} como referencia. Mira la hora de tu hotel en el boleto.` : 'El boleto indica la hora de recogida para tu hotel.'],
							['Apertura y espectáculo', 'Confirma la hora de acceso y la del primer número para tu sesión. Pueden ser distintas.'],
							['Salida del transporte', 'Al llegar, pregunta al asistente la hora y el punto de encuentro para la vuelta.'],
							['Llegada al hotel', coco.returnAt ? `Hacia las ${clockLabel(coco.returnAt)}, según el recorrido del transporte.` : 'El regreso es de madrugada y depende del orden de las paradas.'],
						],
					},
					paragraph('Entre las acrobacias y los números musicales hay ratos para bailar. Si al día siguiente te recogen de madrugada para ir a una isla, deja Coco Bongo para otra fecha.'),
				],
			},
			{
				title: 'Qué incluye la entrada Open Bar con traslado',
				blocks: [
					paragraph(`La [entrada de Coco Bongo con traslado](${href}) cuesta desde **${price} por persona**. Con la entrada Open Bar ves el espectáculo desde la pista. Incluye barra libre nacional y transporte de ida y vuelta desde los hoteles de Punta Cana. Las mesas VIP y las bebidas premium quedan fuera de la tarifa.`),
					paragraph(`Si eliges pagar el depósito, adelantas ${formatPrice(coco.deposit)} por persona y abonas el saldo en la entrada de Coco Bongo. Si te alojas en un apartamento, [busca tu zona]({{pickupZonesHref}}) y confirma dónde te recogerán.`),
					paragraph('Las demás entradas están disponibles bajo consulta. Drink Pack incluye cinco bebidas nacionales los martes y miércoles. Gold Member da acceso a la zona VIP con barra premium y asientos limitados. Front Row añade servicio en mesa.'),
					paragraph(`[Ver precio y fechas de la entrada con traslado](${href}#reservar)`),
				],
			},
			{
				title: 'Cuándo elegir Imagine Cave o el party boat',
				blocks: [
					paragraph(`Si quieres bailar toda la noche, [Imagine Cave](${tourDetailsHref(imagine)}) tiene la pista dentro de una cueva natural. La entrada incluye barra libre nacional. El traslado desde Playa Bávaro o Cabeza de Toro se paga aparte.`),
					paragraph(`Si prefieres volver temprano, el [party boat en Bávaro](${tourDetailsHref(boat)}) combina música, snorkel y baño en la piscina natural. Pueden ir niños. Si quieres ir después al espectáculo, comprueba los dos traslados antes de reservar.`),
					paragraph(`[Comparar Coco Bongo, Imagine y el barco desde tu hotel](${comparison})`),
				],
			},
		],
		tour: { destinationId: 'fiesta', tourSlug: coco.tour.slug, note: 'Elige una fecha y tu hotel para ver cuánto cuesta la entrada Open Bar con el transporte de ida y vuelta.' },
		faqs: [
			{
				question: '¿Dónde está Coco Bongo en Punta Cana?',
				answer: 'En Downtown Punta Cana, en la zona de Bávaro. La excursión incluye el traslado desde tu alojamiento y el regreso al hotel.',
			},
			{
				question: '¿Hay asientos reservados con la entrada general?',
				answer: 'Ves el espectáculo desde la zona común. Si necesitas sentarte durante la noche, consulta las opciones de acceso antes de comprar.',
			},
			{
				question: '¿La hora de cierre coincide con la salida del traslado?',
				answer: 'Pueden ser distintas. Cuando llegues, apunta la hora de encuentro que te indique el asistente y calcula tiempo para salir de la sala.',
			},
		],
	};
}
