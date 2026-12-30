import { formatPrice } from '../../lib/format';
import { inlineMarkdown } from '../../lib/guides/inline-markdown';
import { destinationHref } from '../tours/destinations';
import { samanaContentDate, samanaSeason, whaleAnswer } from '../tours/samana';
import { scheduleLabel, tourDetails, tourDetailsHref, type TourDetails } from '../tours/tours';
import type { GuideContent } from './guide-content';

export const samanaGuideSlug = 'como-es-un-dia-en-samana';

export const needsSamanaUpdate = (slug: string, updatedAt: Date) => slug === samanaGuideSlug && updatedAt < samanaContentDate;

const paragraph = (text: string) => ({ type: 'paragraph' as const, html: inlineMarkdown(text) });

const duration = (tour: TourDetails) => tour.durationHours ? tour.durationHours + ' horas' : 'Día completo';

function childFare(tour: TourDetails) {
	const child = tour.childPrice;
	return child ? `${formatPrice(child.amount)} de ${child.fromAge} a ${child.toAge} años` : 'Consulta la tarifa según la edad';
}

export function reviseSamana(content: GuideContent): GuideContent {
	const three = tourDetails.find((tour) => tour.productKey === 'samana/3-maravillas');
	const limon = tourDetails.find((tour) => tour.productKey === 'samana/cayo-levantado-el-limon');
	if (!three || !limon) return content;

	const href = destinationHref(three.destination);
	const threeHref = tourDetailsHref(three);
	const limonHref = tourDetailsHref(limon);
	const bavaro = limon.pickupFees?.bavaro;
	const age = limon.childPrice?.toAge;
	const ageExample = age && three.childPrice && age > three.childPrice.toAge
		? `Con ${age} años, por ejemplo, se paga la tarifa de adulto en 3 Maravillas y la infantil en El Limón.`
		: 'Comprueba qué tarifa corresponde a la edad de cada niño en la fecha del viaje.';

	return {
		answer: 'Las dos excursiones paran en Cayo Levantado. Si te hace ilusión bañarte bajo la cascada, elige El Limón. A pie, el sendero lleva unos 80 minutos entre ida y vuelta. En 3 Maravillas subes al mirador de Montaña Redonda y, según la fecha, visitas una segunda playa o sales a buscar ballenas.',
		sections: [
			{
				title: 'Cómo se reparte el día desde Punta Cana',
				blocks: [
					paragraph('El día empieza con el traslado al muelle. Después viene la travesía por la bahía de Samaná. Las horas que ves en la tabla incluyen los desplazamientos, así que deja la noche libre si pensabas reservar una cena con hora fija.'),
					{
						type: 'table',
						head: ['Tu día', '3 Maravillas', 'Cayo Levantado y El Limón'],
						rows: [
							['Salidas', scheduleLabel(three.days), scheduleLabel(limon.days)],
							['Duración', duration(three), duration(limon)],
							['En tierra', 'Columpios y mirador de Montaña Redonda', 'Sendero y baño en la cascada El Limón'],
							['Playa', 'Cayo Levantado y, fuera de temporada de ballenas, Playa Esmeralda', 'Cayo Levantado'],
							['Recogida', 'Incluida en las zonas disponibles', 'Con suplemento según el hotel'],
						],
					},
					paragraph('Comprueba en tu boleto la hora y el lugar de recogida. El orden de las paradas puede cambiar. Si tienes margen, reserva para los primeros días del viaje. Así te quedará otra fecha posible si hay que [aplazar la salida por mal tiempo]({{cancellationsHref}}).'),
				],
			},
			{
				title: 'Cuánto tiempo hay de playa en 3 Maravillas',
				blocks: [
					paragraph('En Cayo Levantado, también conocido como isla Bacardí, tienes unos **90 minutos** para nadar o descansar en una tumbona. Si quieres aprovechar el agua desde que llegas, lleva el traje de baño puesto.'),
					paragraph('Fuera de la temporada de ballenas, suma cerca de una hora en Playa Esmeralda. Entre las dos paradas son unas **dos horas y media de playa**. Guarda una muda seca para subir al mirador y probar los columpios de Montaña Redonda.'),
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
					paragraph('Desde el muelle de Las Cañitas cruzas en barco hasta Santa Bárbara de Samaná. Una vez en el sendero de El Limón, calcula **40 minutos a pie por trayecto**, más el tiempo que pases en la cascada. También puedes hacer el recorrido a caballo con un guía.'),
					paragraph('El camino se llena de barro cuando llueve. Lleva calzado cerrado que se pueda mojar y guarda las chanclas para la playa de Cayo Levantado. Al pie del salto puedes bañarte en la piscina natural. Mete una bolsa para separar la ropa mojada de la muda que usarás en el viaje de vuelta.'),
				],
			},
			{
				title: 'Cómo elegir si vas con niños',
				blocks: [
					paragraph('Si el sendero es demasiado largo para los pequeños, 3 Maravillas evita la caminata y tiene una parada en el mirador. En ambas rutas hay que subir y bajar del barco. [Cuéntanos qué edades tienen]({{contactHref}}) antes de reservar si necesitas ayuda en los embarques.'),
					paragraph([limon.minAge ? `La edad mínima para ir a El Limón es de **${limon.minAge} años**.` : '', ageExample].filter(Boolean).join(' ')),
				],
			},
			{
				title: 'Precios y recogida en tu hotel',
				blocks: [
					paragraph('Para comparar lo que pagarás, empieza por tu hotel. En 3 Maravillas tienes la recogida incluida en Bávaro, Arena Gorda, Macao y Uvero Alto. En El Limón se suma al precio de la excursión.'),
					{
						type: 'table',
						head: ['Tarifa habitual', '3 Maravillas', 'El Limón'],
						rows: [
							['Adulto', formatPrice(three.price), formatPrice(limon.price)],
							['Niño', childFare(three), childFare(limon)],
							['Anticipo por persona', formatPrice(three.deposit), formatPrice(limon.deposit)],
						],
					},
					paragraph(`La tarifa de [Cayo Levantado y El Limón](${limonHref}) corresponde a la salida desde Las Cañitas.${bavaro > 0 ? ` Si te alojas en Bávaro, el traslado cuesta ${formatPrice(bavaro)} por persona. Para **dos adultos** el total con recogida es de **${formatPrice(2 * (limon.price + bavaro))}**.` : ''} Para otros hoteles, consulta tu [zona de recogida]({{pickupZonesHref}}).`),
					paragraph('El anticipo se descuenta del total. Si eliges 3 Maravillas y pagas solo el anticipo, lleva el saldo en efectivo. En temporada de ballenas se aplican las tarifas especiales indicadas arriba.'),
					paragraph('En las dos excursiones tienes almuerzo buffet dominicano, agua, refrescos y guía. Lleva efectivo para las compras en el cayo.'),
					paragraph(`[Compara las dos rutas desde tu hotel](${href}#comparar).`),
				],
			},
		],
		faqs: [
			{
				question: '¿Puedo visitar El Limón y Montaña Redonda el mismo día?',
				answer: 'Son excursiones distintas. El Limón combina la cascada con Cayo Levantado. Para subir a Montaña Redonda tienes que elegir 3 Maravillas.',
			},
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
