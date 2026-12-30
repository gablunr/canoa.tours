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
	const pickup = coco.pickupFees?.bavaro;
	const pairTotal = pickup === 0 ? 2 * coco.price : undefined;
	const pairDeposit = 2 * coco.deposit;

	return {
		answer: `En Coco Bongo Punta Cana alternas el baile con números de acrobacia y música en vivo. Con la entrada Open Bar ves el espectáculo de pie, así que elige zapatos con los que aguantes toda la noche. Para entrar a la sesión nocturna debes tener al menos 18 años y presentar un documento oficial vigente con foto.`,
		sections: [
			{
				title: 'Antes de salir del hotel',
				blocks: [
					{
						type: 'list',
						items: [
							'Lleva el pasaporte o tu documento de identidad vigente con foto. Si solo tienes una copia en el móvil, pregunta antes si la aceptan.',
							'Descarga el boleto para abrirlo sin conexión y carga el móvil.',
							'Localiza el punto de recogida del boleto. En un resort grande puedes tardar varios minutos en llegar desde la habitación hasta la recepción o la garita.',
							'Elige con tu grupo un punto de encuentro a la salida por si alguien se pierde en la pista.',
						],
					},
				],
			},
			{
				title: 'Cómo vestir para Coco Bongo Punta Cana',
				blocks: [
					paragraph('Si vienes de la playa, pasa por la habitación antes de cenar. Un pantalón ligero con camiseta o un vestido fresco y unas zapatillas que ya hayas usado son buenas opciones para bailar. Deja el bañador mojado y las chanclas en el hotel.'),
					paragraph('¿Qué haces con el bolso mientras bailas? En la pista no tienes una mesa reservada. Un bolso pequeño cruzado o un bolsillo con cierre te deja las manos libres y el documento a mano. Si vas a una fiesta temática, revisa las indicaciones que acompañan a tu entrada.'),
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
					paragraph('Si estás organizando la semana, busca una noche antes de un día de playa en el hotel. Si vuelves de madrugada y tienes una recogida temprana para Samaná o Saona, apenas te quedarán unas horas para dormir.'),
				],
			},
			{
				title: 'Qué incluye la entrada Open Bar con traslado',
				blocks: [
					paragraph(`La [entrada Open Bar de Canoa](${href}) cuesta desde **${price} por persona**. Incluye la pista, la barra libre de bebidas nacionales y el traslado de ida y vuelta en las zonas cubiertas. Si te alojas en un apartamento, [busca tu zona]({{pickupZonesHref}}) y confirma el punto de encuentro.`),
					paragraph(`Puedes pagar el total al reservar o adelantar **${formatPrice(coco.deposit)} por persona** y abonar el saldo en la entrada de Coco Bongo.`),
					...(pairTotal !== undefined && pairDeposit < pairTotal ? [
						paragraph(`Por ejemplo, para dos adultos con recogida incluida en Bávaro, las entradas suman **${formatPrice(pairTotal)}**. Si eliges el anticipo, pagas ${formatPrice(pairDeposit)} al reservar y los ${formatPrice(pairTotal - pairDeposit)} restantes al llegar, sin extras opcionales.`),
					] : []),
					paragraph('La tarifa de Canoa corresponde a Open Bar. Si buscas un asiento, revisa las [entradas de Coco Bongo Punta Cana](https://www.cocobongo.com/show/punta-cana/?lang=es) para tu fecha y comprueba si incluyen transporte.'),
					{
						type: 'table',
						head: ['Entrada', 'Cuándo elegirla'],
						rows: [
							['Open Bar', 'Quieres bailar en la pista con barra libre nacional y te da igual pasar la noche de pie.'],
							['Drink Pack', 'Te bastan cinco bebidas nacionales. Consulta la disponibilidad para el martes o el miércoles.'],
							['Gold Member', 'Quieres un asiento reservado en la zona VIP y barra premium.'],
							['Front Row', 'Prefieres la primera fila de la zona Gold Member para ver el escenario sin obstáculos.'],
						],
					},
					paragraph(`[Ver precio y fechas de la entrada con traslado](${href}#reservar)`),
				],
			},
			{
				title: 'Cuándo elegir Imagine Cave o el party boat',
				blocks: [
					paragraph(`Si prefieres una discoteca al espectáculo, [Imagine Cave](${tourDetailsHref(imagine)}) tiene la pista dentro de una cueva natural. Con Canoa puedes ir ${scheduleWhen(imagine.days)}. La entrada incluye barra libre nacional y el traslado se paga aparte.`),
					paragraph(`Si prefieres volver temprano, el [party boat en Bávaro](${tourDetailsHref(boat)}) combina música, snorkel y baño en la piscina natural. Pueden ir niños. Si quieres ir después al espectáculo, comprueba los dos traslados antes de reservar.`),
					paragraph(`[Comparar Coco Bongo, Imagine y el barco desde tu hotel](${comparison})`),
				],
			},
		],
		tour: { destinationId: 'fiesta', tourSlug: coco.tour.slug, note: 'Elige una fecha y tu hotel para ver cuánto cuesta la entrada Open Bar con el transporte de ida y vuelta.' },
		faqs: [
			{
				question: '¿Dónde está Coco Bongo en Punta Cana?',
				answer: 'En Downtown Punta Cana, en la zona de Bávaro. Para organizar el traslado, confirma que tu hotel esté en una de las zonas de recogida incluidas.',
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
