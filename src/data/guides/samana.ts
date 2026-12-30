import { formatPrice } from '../../lib/format';
import { inlineMarkdown } from '../../lib/guides/inline-markdown';
import { destinationHref } from '../tours/destinations';
import { samanaContentDate, samanaSeason, whaleAnswer } from '../tours/samana';
import { scheduleLabel, tourDetails, tourDetailsHref } from '../tours/tours';
import type { GuideContent } from './guide-content';

export const samanaGuideSlug = 'como-es-un-dia-en-samana';

export const needsSamanaUpdate = (slug: string, updatedAt: Date) => slug === samanaGuideSlug && updatedAt < samanaContentDate;

const paragraph = (text: string) => ({ type: 'paragraph' as const, html: inlineMarkdown(text) });

export function reviseSamana(content: GuideContent): GuideContent {
	const three = tourDetails.find((tour) => tour.productKey === 'samana/3-maravillas');
	const limon = tourDetails.find((tour) => tour.productKey === 'samana/cayo-levantado-el-limon');
	if (!three || !limon) return content;

	const href = destinationHref(three.destination);
	const threeHref = tourDetailsHref(three);
	const limonHref = tourDetailsHref(limon);

	return {
		answer: 'Las dos rutas te llevan a la playa de Cayo Levantado. La de El Limón añade una caminata o un paseo a caballo hasta la cascada. En 3 Maravillas tienes el mirador de Montaña Redonda y, según la fecha, otra playa o una salida para ver ballenas.',
		sections: [
			{
				title: 'Cómo se reparte el día desde Punta Cana',
				blocks: [
					paragraph('Reserva el día entero para Samaná. A las visitas hay que sumar el viaje al embarcadero y los cruces en barco. La hora de recogida depende de tu hotel y se confirma en el boleto.'),
					{
						type: 'table',
						head: ['Tu día', '3 Maravillas', 'Cayo Levantado y El Limón'],
						rows: [
							['Salidas', scheduleLabel(three.days), scheduleLabel(limon.days)],
							['Duración', 'Día completo', limon.durationHours ? limon.durationHours + ' horas' : 'Día completo'],
							['En tierra', 'Columpios y mirador de Montaña Redonda', 'Sendero y baño en la cascada El Limón'],
							['En el mar', 'Cayo Levantado y Playa Esmeralda o ballenas', 'Cruce desde Las Cañitas y visita a Cayo Levantado'],
							['Recogida', 'Incluida en las zonas disponibles', 'Con suplemento según el hotel'],
						],
					},
					paragraph('Elige una fecha al principio de tus vacaciones. Si hay que aplazar la excursión por mal tiempo, pueden pasar varios días hasta la siguiente salida. Revisa las [condiciones de cancelación]({{cancellationsHref}}) antes de elegir tu fecha.'),
				],
			},
			{
				title: 'Cuánto tiempo hay de playa en 3 Maravillas',
				blocks: [
					paragraph('En Cayo Levantado, también conocido como isla Bacardí, tienes unos **90 minutos** para nadar o descansar en una tumbona. Si quieres aprovechar el agua desde que llegas, lleva el traje de baño puesto.'),
					paragraph('Fuera de la temporada de ballenas, tienes cerca de una hora en Playa Esmeralda antes de subir a los columpios de Montaña Redonda.'),
				],
			},
			{
				title: 'Cuándo ver ballenas en Samaná',
				blocks: [
					paragraph(samanaSeason(three)),
					paragraph(`Si quieres salir a buscarlas, elige [3 Maravillas](${threeHref}). El barco recorre la bahía y la ruta conserva Cayo Levantado y Montaña Redonda. El avistamiento depende de los animales y no está garantizado.`),
					paragraph('En la excursión a El Limón cruzas la bahía rumbo a Santa Bárbara de Samaná. El barco no se detiene a buscar ballenas.'),
				],
			},
			{
				title: 'De Las Cañitas a la cascada El Limón',
				blocks: [
					paragraph('Para visitar la cascada, primero cruzas la bahía hasta Santa Bárbara de Samaná. En el sendero calcula **40 minutos a pie por trayecto**. Si prefieres ir a caballo, un cuidador te acompaña y puedes dejarle una propina.'),
					paragraph('El camino se llena de barro cuando llueve. Lleva calzado cerrado que se pueda mojar y guarda las chanclas para la playa de Cayo Levantado. En la cascada puedes bañarte en la piscina natural al pie del salto.'),
				],
			},
			{
				title: 'Cómo elegir si vas con niños',
				blocks: [
					paragraph('Si el sendero es demasiado largo para los pequeños, 3 Maravillas evita la caminata y tiene una parada en el mirador. En ambas rutas hay que subir y bajar del barco. [Cuéntanos qué edades tienen]({{contactHref}}) antes de reservar si necesitas ayuda en los embarques.'),
					paragraph('Mira las edades al comparar los precios. En 3 Maravillas un niño de 11 años paga como adulto. Para la ruta de El Limón todavía tiene tarifa infantil.'),
				],
			},
			{
				title: 'Precios y recogida en tu hotel',
				blocks: [
					paragraph(`[3 Maravillas](${threeHref}) cuesta desde **${formatPrice(three.price)} por adulto** con recogida en Bávaro, Arena Gorda, Macao y Uvero Alto. Si pagas un anticipo de ${formatPrice(three.deposit)} por persona, lleva el saldo en efectivo.`),
					paragraph(`[Cayo Levantado y El Limón](${limonHref}) cuesta desde **${formatPrice(limon.price)} por adulto**. El anticipo es de ${formatPrice(limon.deposit)} por persona. La recogida hasta Las Cañitas se cobra según tu [zona de recogida]({{pickupZonesHref}}).`),
					paragraph('En las dos excursiones tienes almuerzo buffet dominicano, agua, refrescos y guía. Lleva efectivo para las compras en el cayo.'),
					paragraph(`[Compara las dos rutas desde tu hotel](${href}#comparar).`),
				],
			},
		],
		faqs: [
			{
				question: '¿Se ven ballenas en estas rutas?',
				answer: whaleAnswer(three.seasonal),
			},
			{
				question: '¿Qué pasa si llueve el día de la excursión?',
				answer: 'Antes de salir, mira el pronóstico de Samaná, que puede ser distinto al de Punta Cana. Si hay que suspender el recorrido por mal tiempo, la reserva pasa a la siguiente salida disponible.',
			},
			{
				question: '¿Qué conviene llevar en la mochila?',
				answer: 'Traje de baño, toalla, protector solar, calzado cerrado para el sendero, una muda y algo de efectivo para las propinas y los puestos de la playa.',
			},
		],
	};
}
