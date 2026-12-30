import { formatPrice } from '../../lib/format';
import { inlineMarkdown } from '../../lib/guides/inline-markdown';
import { company, whatsappMessageHref } from '../site/company';
import { scheduleWhen } from '../tours/schedule-text';
import { baptismPrice, catalinaFlightNote, divingPricesFromBavaro, sharedBoatAnswer } from '../tours/catalina';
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
	const snorkelFee = snorkel.pickupFees?.bavaro;
	const diveFee = dive.pickupFees?.bavaro;
	const sameDays = snorkel.days.filter(day => dive.days.includes(day));
	const mixedTotal = Number.isFinite(snorkelFee) && Number.isFinite(diveFee)
		? snorkel.price + snorkelFee + dive.price + diveFee
		: undefined;
	const baptismHref = company.whatsapp
		? whatsappMessageHref(company.whatsapp, 'Hola, me interesa el bautismo de buceo en Isla Catalina el [fecha]. Somos [personas] y nos alojamos en [hotel]. ¿Hay plazas y cuánto cuesta con traslado?')
		: '{{contactHref}}';
	const overlap = child && dive.minAge ? Math.max(child.fromAge, dive.minAge) : undefined;
	const ageNote = !child || !overlap || overlap > child.toAge ? ''
		: overlap === child.toAge ? ` A los ${overlap} años aún se aplica la tarifa infantil de snorkel.`
		: ` Entre los ${overlap} y los ${child.toAge} años todavía hay tarifa infantil para snorkel.`;

	return {
		answer: 'Si te ilusiona ver los peces de El Acuario, puedes hacerlo con máscara y tubo. Para recorrer La Pared necesitas bucear con botella. Puedes probarlo por primera vez con un instructor, incluso si tu acompañante prefiere hacer snorkel.',
		sections: [
			{
				title: 'Snorkel, bautismo o buceo con certificado',
				blocks: [
					{
						type: 'table',
						head: ['Tu plan', 'Qué haces en el agua', 'Precio sin traslado'],
						rows: [
							['Snorkel', 'Una hora y media en El Acuario con máscara, tubo y chaleco.', formatPrice(snorkel.price) + ' por adulto'],
							['Bautismo', 'Instrucción y dos inmersiones adaptadas a principiantes.', baptism ? formatPrice(baptism) + ' por adulto' : 'Consulta la tarifa por WhatsApp'],
							['Buceo con certificado PADI', 'Dos inmersiones con instructor en El Muro (La Pared) y El Acuario.', formatPrice(dive.price) + ' por persona'],
						],
					},
					paragraph('En **El Acuario** entras al agua desde el barco. El fondo está a una profundidad de 3 a 6 metros. Cuando el agua está clara, puedes seguir con la vista a los peces entre los corales. Si buceas, ves ese mismo arrecife de cerca y haces otra inmersión junto a la caída de coral de **La Pared**.'),
					paragraph('Después del arrecife, en ambos casos tienes buffet dominicano en la playa, bebidas y tumbonas. Si eliges snorkel, también visitarás Altos de Chavón.'),
				],
			},
			{
				title: 'Qué cambia si buceas por primera vez',
				blocks: [
					paragraph('En el **bautismo** el instructor te enseña a usar el equipo antes de las dos inmersiones. La profundidad depende de tu experiencia y del estado del mar. Al terminar habrás probado el buceo, pero para obtener una certificación tendrás que hacer un curso aparte.'),
					paragraph(`Si nunca has buceado, [pide el bautismo por WhatsApp](${baptismHref}). La tarifa de [buceo que puedes reservar en la web](${diveHref}) es para quien ya tiene certificado PADI. Lleva el tuyo para que el centro pueda comprobar tu nivel.`),
					paragraph('El centro te pedirá un cuestionario de salud. Si tienes dudas, consulta antes de reservar si necesitas una valoración médica.'),
					paragraph(catalinaFlightNote),
					paragraph(`Si tu vuelo de vuelta sale el sábado por la mañana, una segunda inmersión el viernes por la tarde dejaría menos de 24 horas. En ese caso, adelanta el buceo a otro día o elige [snorkel en El Acuario](${snorkelHref}).`),
				],
			},
			{
				title: 'Cómo elegir si viajas con niños',
				blocks: [
					paragraph('Piensa en cómo se siente tu hijo en el mar cuando no hace pie. En El Acuario se entra desde el barco, lejos de la orilla. Pregunta al guía qué nivel de natación pide, si hay chaleco de su talla y quién debe acompañarlo en el agua.'),
					...(child ? [paragraph(`De ${child.fromAge} a ${child.toAge} años, el snorkel cuesta **${formatPrice(child.amount)} por niño** sin traslado.${Number.isFinite(snorkelFee) ? ` Dos adultos y un niño de esa franja de edad con recogida en Bávaro pagan **${formatPrice(2 * snorkel.price + child.amount + 3 * snorkelFee)} en total**.` : ''}`)] : []),
					...(dive.minAge ? [paragraph(`La edad mínima para bucear es de **${dive.minAge} años**.${ageNote} Antes de reservar el bautismo de un menor, confirma con el centro los permisos y requisitos.`)] : []),
					paragraph('Si viajas con un bebé, confirma antes si puede ir en el barco. Indícalo en la reserva para que el equipo lo tenga en cuenta. No se cobra por añadirlo.'),
				],
			},
			{
				title: '¿Vamos en el mismo barco si uno bucea y el otro hace snorkel?',
				blocks: [
					paragraph(sharedBoatAnswer),
					...(sameDays.length ? [
						paragraph(`Las dos salidas coinciden **${scheduleWhen(sameDays)}**. Si sales del hotel con tu acompañante, pregunta antes de reservar si también coinciden los horarios de recogida y de regreso.`),
						...(mixedTotal ? [paragraph(`Por ejemplo, para dos adultos que salen de Bávaro, uno con snorkel y otro con certificado PADI, el total es **${formatPrice(mixedTotal)} con traslado**.${baptism ? ` Si en vez de buceo certificado eliges el bautismo, el total para los dos es **${formatPrice(mixedTotal - dive.price + baptism)}**.` : ''}`)] : []),
					] : []),
				],
			},
			{
				title: 'Horario y precio desde Punta Cana',
				blocks: [
					paragraph('El traslado desde el hotel hasta el río Cumayasa, en La Romana, se paga según tu [zona de recogida]({{pickupZonesHref}}). Si llegas por tu cuenta, confirma el muelle y la hora límite con el equipo antes de salir.'),
					{
						type: 'table',
						head: ['Desde el hotel', 'Snorkel', 'Buceo PADI'],
						rows: [
							['Salidas', scheduleLabel(snorkel.days), scheduleLabel(dive.days)],
							['Duración', ...[snorkel, dive].map((tour) => tour.durationHours ? tour.durationHours + ' horas' : 'Día completo')],
							['Anticipo por persona', formatPrice(snorkel.deposit), formatPrice(dive.deposit)],
						],
					},
					paragraph('Si eliges pagar solo el anticipo, se descuenta del total y abonas el resto el día de la excursión.'),
					...(pickup ? [paragraph(`${pickup}${Number.isFinite(snorkelFee) ? ` Desde esa misma zona, el snorkel cuesta ${formatPrice(snorkel.price + snorkelFee)} por adulto.` : ''}`)] : []),
					paragraph(`Si te alojas en otra zona, [compara el snorkel y el buceo con la recogida en tu hotel](${href}#comparar). La hora exacta de recogida figurará en tu boleto.`),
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
				answer: 'La parada de snorkel en El Acuario dura alrededor de una hora y media. Para saber cuánto dura cada inmersión de buceo, consulta al centro antes de reservar.',
			},
			{
				question: '¿Qué debo llevar a Isla Catalina?',
				answer: 'Traje de baño, toalla, protector solar, una camiseta para el agua y una muda seca. Si vas a bucear y tienes certificado, llévalo contigo.',
			},
		],
	};
}
