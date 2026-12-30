import { formatPrice } from '../../lib/format';
import { inlineMarkdown } from '../../lib/guides/inline-markdown';
import { saonaPortDeadline, vipPassengers } from '../tours/saona';
import { clockLabel, scheduleWhen, tourDetails, tourDetailsHref, type TourDetails } from '../tours/tours';
import type { GuideBlock, GuideContent } from './guide-content';

const paragraph = (text: string): GuideBlock => ({ type: 'paragraph', html: inlineMarkdown(text) });
const list = (items: string[]): GuideBlock => ({ type: 'list', items: items.map(inlineMarkdown) });
const tourByKey = (key: string) => tourDetails.find((tour) => tour.productKey === key);
const tourLink = (tour: TourDetails | undefined, label: string) => tour ? `[${label}](${tourDetailsHref(tour)})` : label;
const pickup = (tour?: TourDetails) => tour?.pickupFrom && tour.pickupTo
	? `${clockLabel(tour.pickupFrom)}–${clockLabel(tour.pickupTo)}`
	: 'Según el hotel';
const arrival = (tour?: TourDetails) => tour?.returnAt ? `Hacia las ${clockLabel(tour.returnAt)}` : 'Según la ruta';

function childFares(vip?: TourDetails, catalina?: TourDetails) {
	const a = vip?.childPrice;
	const b = catalina?.childPrice;
	if (!vip || !a || !b) return 'Al comparar el presupuesto, comprueba qué edades tienen tarifa infantil en la fecha del viaje.';
	const age = a.toAge + 1;
	const example = age >= b.fromAge && age <= b.toAge
		? ` Si tu hijo ya tiene **${age} años**, en Saona VIP paga como adulto (${formatPrice(vip.price)}) y en Catalina aún paga ${formatPrice(b.amount)}.`
		: '';
	return `En Saona VIP 4 Playas, los niños de ${a.fromAge} a ${a.toAge} años pagan ${formatPrice(a.amount)}. En el snorkel de Catalina, los niños de ${b.fromAge} a ${b.toAge} años pagan ${formatPrice(b.amount)}. Son precios sin traslado.${example}`;
}

export function islandsContent(publishedPath?: (slug: string) => string | undefined): GuideContent {
	const guideLink = (title: string, slug: string) => {
		const href = publishedPath?.(slug);
		return href ? `[${title}](${href})` : title;
	};
	const catamaran = tourByKey('isla-saona/catamaran');
	const catalina = tourByKey('isla-catalina/snorkel');
	const vip = tourByKey('isla-saona/vip-4-playas');
	const firstClass = tourByKey('isla-saona/first-class');
	const privateBoat = tourByKey('isla-saona/privada');
	const dive = tourByKey('isla-catalina/buceo');
	const availableWithoutVip = catalina?.days.filter(day => !vip?.days.includes(day));

	return {
		answer: 'Para un día de playa desde Punta Cana, elegiríamos Isla Saona VIP 4 Playas. Tienes más de seis horas de playa y una última parada en la piscina natural. Si prefieres el snorkel, en Isla Catalina puedes nadar una hora y media sobre el arrecife de El Acuario.',
		sections: [
			{
				title: 'Dónde disfrutar más de la playa',
				blocks: [
					paragraph(`En ${tourLink(vip, 'Saona VIP 4 Playas')} te bañas en dos calas de camino a la isla. En la tercera playa dejas la toalla, almuerzas bajo las palmeras y tienes tiempo para volver al agua. La cuarta parada es **la piscina natural**.`),
					paragraph('¿Has visto las fotos de Saona en las que la gente está de pie en el mar y la orilla apenas se distingue a lo lejos? Se hacen aquí. La lancha se detiene sobre un banco de arena y te bajas al agua en pleno mar.'),
					paragraph('En **Catalina** la playa llega después del arrecife. Puedes dejar las gafas de snorkel, almorzar y buscar una tumbona, incluida en la excursión. Si te gusta instalarte en un sitio y quedarte allí hasta la hora de volver, quizá prefieras este plan.'),
					paragraph('Para situarte, [Isla Saona](https://es.godominicanrepublic.com/que-hacer/isla-saona) forma parte del Parque Nacional Cotubanamá. [Isla Catalina](https://es.godominicanrepublic.com/que-hacer/isla-catalina) está frente a La Romana y también recibe pasajeros de cruceros. La cantidad de gente en la arena depende de la playa y de cuántos barcos coincidan al llegar.'),
				],
			},
			{
				title: '¿Se puede hacer snorkel en las dos islas?',
				blocks: [
					paragraph(`Puedes llevar tus gafas a Saona y explorar la orilla por tu cuenta. Si lo que quieres es nadar sobre un arrecife, reserva el ${tourLink(catalina, 'snorkel en Isla Catalina')}. Tienes **una hora y media de snorkel en El Acuario**. La excursión incluye máscara, tubo y chaleco.`),
					paragraph('En El Acuario miras hacia abajo desde la superficie. Hay entre 3 y 6 metros de profundidad y, si hay buena visibilidad, puedes seguir con la vista a los peces entre los corales. En la piscina natural de Saona, en cambio, bajo los pies encontrarás sobre todo arena. Puede que veas alguna estrella de mar. Déjala en el fondo, sin tocarla ni levantarla para una foto.'),
					paragraph(`Para conocer **La Pared**, también llamada El Muro, necesitas bucear con botella. La reserva online de buceo requiere certificado PADI. Si es tu primera inmersión, pide el bautismo por WhatsApp. Puedes ${guideLink('comparar las tres opciones de Catalina', 'snorkel-o-buceo-en-isla-catalina')} antes de elegir.`),
				],
			},
			{
				title: 'Cuánto tiempo pasas en la isla y cuánto en el barco',
				blocks: [
					paragraph('Reserva el día entero para cualquiera de las dos excursiones. Estos horarios son orientativos. Para la recogida en el hotel, sigue la hora de tu boleto.'),
					{
						type: 'table',
						head: ['Tu día', 'Saona VIP 4 Playas', 'Catalina con snorkel'],
						rows: [
							['Recogida en el hotel', pickup(vip), pickup(catalina)],
							['Embarque', 'Puerto de Bayahíbe', 'Río Cumayasa'],
							['Por la mañana', 'Lancha rápida y baño en dos calas', '1 h 30 min de snorkel en El Acuario'],
							['En la isla', 'Tercera playa y almuerzo dominicano', 'Buffet, tumbona y baño en la playa'],
							['Regreso', 'Piscina natural y lancha rápida a Bayahíbe', 'Barco hacia el río Cumayasa'],
							['Vuelta al hotel', arrival(vip), arrival(catalina)],
						],
					},
					paragraph(`En la VIP vas y vuelves en lancha rápida. Eso te deja **más de seis horas de playa** a lo largo del día. Si eliges ${tourLink(catamaran, 'Saona en catamarán')}, la ida dura unas dos horas y tienes unas **tres horas y media entre la playa y la piscina natural**.`),
					paragraph('En Catalina, la hora y media de snorkel va aparte del rato que pasas en la playa. El itinerario incluye también una parada en **Altos de Chavón**.'),
					paragraph(`Si llegas por tu cuenta al [puerto de Bayahíbe](/isla-saona#embarque), tienes que estar allí **a más tardar a las ${saonaPortDeadline}** para las salidas compartidas a Saona. Para Catalina, el punto de encuentro está en el río Cumayasa. Antes de contratar un taxi, [pide la ubicación exacta y la hora de encuentro]({{contactHref}}).`),
				],
			},
			{
				title: 'Saona o Catalina con niños',
				blocks: [
					paragraph('Si tus hijos disfrutan explorando calas y quieren bañarse en todas, elegiríamos **Saona VIP**. Con niños pequeños, piensa en cuántas veces tendrás que recoger las cosas y volver a embarcar. Si prefieres pasar el rato en una sola playa con tumbona y comer en mesa, mira **First Class**.'),
					paragraph('Si ya hacen snorkel, **Catalina** puede ser lo mejor del viaje. Ten en cuenta que en El Acuario se entra al agua desde el barco. Antes de reservar, consulta el nivel de natación que pide el guía, las tallas de chaleco y quién acompaña a los menores.'),
					paragraph(childFares(vip, catalina)),
					paragraph('Si tu hijo aún no llega a la edad mínima de la tarifa infantil, consulta el precio antes de reservar. Los bebés viajan gratis y hay que incluirlos en la reserva. Si llevas carrito, consulta si se puede subir a bordo y dónde se guarda.'),
				],
			},
			{
				title: 'Qué excursión elegir según tu plan',
				blocks: [
					paragraph('¿Saona VIP o First Class? Fíjate en el trayecto. En la VIP vas en lancha para aprovechar las calas. En First Class, parte del atractivo es la propia travesía en catamarán.'),
					list([
						...(vip ? [`**Quieres conocer varias playas.** Nuestra primera opción es ${tourLink(vip, 'Saona VIP 4 Playas')}. La lancha lleva hasta ${vipPassengers} pasajeros y sale ${scheduleWhen(vip.days)}.`] : []),
						...(firstClass ? [`**Buscas comodidad.** En ${tourLink(firstClass, 'Saona First Class')} tienes una zona reservada en el catamarán, tumbona en la playa y almuerzo servido en mesa. Sale ${scheduleWhen(firstClass.days)}.`] : []),
						...(catamaran ? [`**Prefieres gastar menos.** ${tourLink(catamaran, 'Saona en catamarán')} cuesta ${formatPrice(catamaran.price)} por adulto sin traslado. Disfrutas de música en cubierta a la ida y vuelves en lancha rápida.`] : []),
						...(privateBoat ? [`**Quieres decidir cuánto tiempo pasar en cada sitio.** En la ${tourLink(privateBoat, 'lancha privada de Saona')} puedes acordar las paradas con el capitán. El precio es de ${formatPrice(privateBoat.price)} por grupo${privateBoat.maxGroupSize ? ` de hasta ${privateBoat.maxGroupSize} personas` : ''} antes de los posibles suplementos de recogida.`] : []),
						...(dive ? [`**Uno quiere bucear y el otro hacer snorkel.** En Catalina los dos salen en el mismo barco. Comprueba que haya plazas para el snorkel y para la ${tourLink(dive, 'excursión de buceo')} en la misma fecha.`] : []),
					]),
					paragraph(`Si quieres cambiar de playa varias veces, revisa ${guideLink('qué llevar a Isla Saona', 'que-llevar-a-isla-saona')}. Una bolsa pequeña que puedas cerrar bien resulta mucho más cómoda al cambiar de embarcación.`),
				],
			},
			{
				title: '¿Vale la pena visitar las dos en un mismo viaje?',
				blocks: [
					paragraph('Si te apetece recorrer las calas de Saona y también explorar el arrecife de Catalina, merece la pena visitar las dos. Si lo que buscas es descansar en la playa, elige una y guarda el otro día para el hotel.'),
					list([
						'**4 o 5 días** Elige una isla y deja un día libre por si la salida cambia de fecha.',
						`**Una semana** Puedes combinar una isla con un paseo por la ${guideLink('Zona Colonial de Santo Domingo', 'que-ver-en-la-zona-colonial')}. Si prefieres conocer ambas islas, deja un día de descanso entre las dos salidas.`,
						'**10 días o más** Prueba a ir a Saona al principio del viaje y a Catalina a mitad de las vacaciones. Así tendrás margen para cambiar de fecha.',
					]),
					paragraph(`Para organizar el resto del viaje, consulta ${guideLink('cuántas excursiones hacer en Punta Cana', 'cuantas-excursiones-hacer-en-punta-cana')} y [qué pasa si se aplaza una salida]({{cancellationsHref}}).`),
				],
			},
			{
				title: 'Si solo tienes un día libre',
				blocks: [
					paragraph(`Para una primera visita nos quedaríamos con ${tourLink(vip, '**Saona VIP 4 Playas**')}. La gracia está en cómo cambia el paisaje de una parada a otra, desde las calas de la mañana hasta el banco de arena en mitad del mar.`),
					...(firstClass ? [paragraph(`Si prefieres instalarte en una playa y quedarte allí hasta la vuelta, elegiríamos ${tourLink(firstClass, 'Saona First Class')}. Tienes la tumbona reservada y te sirven el almuerzo en la mesa.`)] : []),
					paragraph(`Si lo primero que has metido en la maleta son las gafas de snorkel, ve a ${tourLink(catalina, 'Isla Catalina')}. Podrás nadar sobre el arrecife de El Acuario y todavía te quedará la playa después.`),
					...(vip && availableWithoutVip?.length ? [paragraph(`**¿Ya tienes fecha?** El snorkel en Catalina también sale ${scheduleWhen(availableWithoutVip)}, cuando no hay salida de Saona VIP. Si prefieres ir a Saona, consulta el calendario de First Class y del catamarán.`)] : []),
					paragraph('Puedes comparar [las salidas a Saona](/isla-saona#comparar) o consultar [las opciones de Catalina](/isla-catalina#comparar) con recogida en tu zona.'),
				],
			},
		],
		faqs: [
			{
				question: '¿Se puede ir a Saona y Catalina el mismo día?',
				answer: 'Las salidas de Canoa ocupan el día completo y parten de puertos distintos. Para hacer ambas excursiones tendrás que reservar dos fechas.',
			},
			{
				question: '¿En qué isla está el agua más transparente?',
				answer: 'En la piscina natural de Saona el fondo de arena está muy cerca de la superficie. Para ver corales a varios metros de profundidad en Catalina importa la visibilidad de ese día. Una foto del agua turquesa desde el barco dice poco sobre lo que se verá al sumergir la cara.',
			},
			{
				question: '¿En cuál suele haber menos gente?',
				answer: `Depende de cuántos barcos coincidan en cada playa. En Saona VIP la lancha lleva un máximo de ${vipPassengers} pasajeros. Si prefieres navegar solo con tu grupo, puedes reservar una lancha privada. Las playas se comparten con otros visitantes.`,
			},
			{
				question: '¿Puedo ir a Catalina si no sé nadar?',
				answer: 'Sí, puedes ir como acompañante sin entrar al agua durante el snorkel. Avísanos al reservar. Después de la parada en el arrecife podrás disfrutar de la playa y el almuerzo con el resto del grupo.',
			},
			{
				question: '¿En qué isla hay menos sargazo?',
				answer: 'Depende del tramo de costa y del día. Si es importante para ti, pregunta por la playa concreta prevista para tu salida y pide una foto reciente. Las imágenes de otra playa de la misma isla pueden dar una impresión muy distinta.',
			},
			{
				question: '¿Qué isla conviene si me alojo en Bayahíbe?',
				answer: `Para Saona ya estás cerca del puerto de salida. Si vas por tu cuenta, confirma el punto de encuentro y llega a más tardar a las ${saonaPortDeadline} para las salidas compartidas. Para el snorkel en Catalina tendrás que desplazarte al río Cumayasa.`,
			},
			{
				question: '¿Qué pasa si se aplaza la salida por mal tiempo?',
				answer: 'Si las autoridades o los avisos meteorológicos impiden salir, en Canoa pasamos la reserva a la siguiente fecha disponible sin coste adicional. Si contrataste el seguro de cancelación y esa fecha no te viene bien, puedes pedir la devolución de la excursión. El seguro no se reembolsa.',
			},
		],
	};
}
