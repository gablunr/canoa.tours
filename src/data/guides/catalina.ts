import { formatPrice } from '../../lib/format';
import { inlineMarkdown } from '../../lib/guides/inline-markdown';
import { baptismPrice, catalinaFlightNote, divingPricesFromBavaro } from '../tours/catalina';
import { destinationHref } from '../tours/destinations';
import { scheduleLabel, tourDetails, tourDetailsHref } from '../tours/tours';
import type { GuideContent } from './guide-content';

const paragraph = (text: string) => ({ type: 'paragraph' as const, html: inlineMarkdown(text) });

export function reviseCatalina(content: GuideContent): GuideContent {
	const snorkel = tourDetails.find((tour) => tour.productKey === 'isla-catalina/snorkel');
	const dive = tourDetails.find((tour) => tour.productKey === 'isla-catalina/buceo');
	if (!snorkel || !dive) return content;

	const href = destinationHref(snorkel.destination);
	const snorkelHref = tourDetailsHref(snorkel);
	const diveHref = tourDetailsHref(dive);
	const child = snorkel.childPrice;
	const baptism = baptismPrice(dive);
	const pickup = divingPricesFromBavaro(dive);

	return {
		answer: 'Para observar los peces desde la superficie, elige snorkel en El Acuario. Si quieres bajar con botella en El Muro y El Acuario, tienes dos opciones. Con certificado PADI puedes reservar online. Para tu primera vez, solicita el bautismo por WhatsApp.',
		sections: [
			{
				title: 'Snorkel, bautismo o buceo con certificado',
				blocks: [
					{
						type: 'table',
						head: ['Tu plan', 'Qué haces en el agua', 'Precio sin traslado'],
						rows: [
							['Snorkel', 'Una parada en El Acuario con máscara, tubo y chaleco.', formatPrice(snorkel.price) + ' por adulto'],
							['Bautismo', 'Instrucción y dos inmersiones adaptadas a principiantes.', baptism ? formatPrice(baptism) + ' por adulto' : 'Consulta la tarifa por WhatsApp'],
							['Buceo con certificado PADI', 'Dos inmersiones con instructor en El Muro y El Acuario.', formatPrice(dive.price) + ' por persona'],
						],
					},
					...(pickup ? [paragraph(pickup)] : []),
					paragraph('En El Acuario el fondo está a entre 3 y 6 metros y puedes ver los peces del arrecife desde arriba. En El Muro, también llamado La Pared, el coral forma un desnivel que cae hacia aguas profundas. Esta parada es parte de la excursión de buceo.'),
					paragraph('Después de las actividades en el agua, las dos excursiones incluyen almuerzo buffet dominicano y tumbonas en la playa.'),
				],
			},
			{
				title: 'Qué cambia si buceas por primera vez',
				blocks: [
					paragraph('El **bautismo** es la primera experiencia con botella. El instructor te explica el equipo y adapta la profundidad de las inmersiones a tu nivel y a las condiciones del mar. El bautismo no incluye un curso para obtener el certificado.'),
					paragraph('Si ya buceas, lleva el certificado para que el centro compruebe tu nivel. Antes de entrar al agua tendrás que completar un cuestionario de salud. Si tienes dudas, pregunta con antelación si necesitas una valoración médica.'),
					paragraph(catalinaFlightNote),
				],
			},
			{
				title: 'Cómo elegir si viajas con niños',
				blocks: [
					...(child ? [paragraph(`La tarifa infantil de [snorkel](${snorkelHref}) es de **${formatPrice(child.amount)} de ${child.fromAge} a ${child.toAge} años** antes de la recogida. La tarifa indica cuánto cuesta la excursión. Para entrar al agua, confirma con el guía el nivel de natación, la talla del chaleco y quién acompaña al menor.`)] : []),
					...(dive.minAge ? [paragraph(`En [buceo](${diveHref}) la edad mínima es de **${dive.minAge} años**. ${child && dive.minAge <= child.toAge ? `Entre los ${dive.minAge} y los ${child.toAge} años todavía hay tarifa infantil para snorkel. ` : ''}Para el bautismo, consulta los permisos que pide el centro y cómo registrar al menor en la reserva.`)] : []),
					paragraph('Si viajas con un bebé, usa el contador gratuito para avisarnos. Antes de reservar, confirma si puede acompañarte en el barco.'),
				],
			},
			{
				title: '¿Y si uno quiere bucear y el otro hacer snorkel?',
				blocks: [
					paragraph('Que las dos excursiones salgan del río Cumayasa no garantiza que compartan barco ni que coincidan en la playa. Antes de hacer dos reservas, [dinos tu fecha y cuántos van a cada actividad]({{contactHref}}) para confirmar los traslados y el punto de encuentro.'),
				],
			},
			{
				title: 'Horario y precio desde Punta Cana',
				blocks: [
					paragraph('El traslado desde el hotel hasta el río Cumayasa, en La Romana, se paga según tu [zona de recogida]({{pickupZonesHref}}). Si llegas por tu cuenta, confirma el muelle y la hora límite con el equipo antes de salir.'),
					{
						type: 'table',
						head: ['Desde el hotel', 'Snorkel', 'Buceo'],
						rows: [
							['Salidas', scheduleLabel(snorkel.days), scheduleLabel(dive.days)],
							['Duración', ...[snorkel, dive].map((tour) => tour.durationHours ? tour.durationHours + ' horas' : 'Día completo')],
						],
					},
					paragraph(`[Ver snorkel en Isla Catalina](${snorkelHref}) o [reservar buceo con certificado PADI](${diveHref}). Para un [bautismo de buceo]({{contactHref}}), indica la fecha y cuántos van a participar.`),
					paragraph(`[Comparar precios con recogida en tu hotel](${href}#comparar).`),
				],
			},
		],
		faqs: [
			{
				question: '¿Hace falta certificado para ver La Pared?',
				answer: 'No. En el bautismo haces dos inmersiones con instructor, una en La Pared y otra en El Acuario. Si eliges snorkel, tu parada es en El Acuario.',
			},
			{
				question: '¿Cuánto dura cada parada en el agua?',
				answer: 'Entre una parada y otra también hay que embarcar, desplazarse y preparar el equipo. Si necesitas saber cuántos minutos estarás en el agua, consulta al centro para tu fecha.',
			},
			{
				question: '¿Qué debo llevar a Isla Catalina?',
				answer: 'Traje de baño, toalla, protector solar, una camiseta para el agua y una muda seca. Si vas a bucear y tienes certificado, llévalo contigo.',
			},
		],
	};
}
