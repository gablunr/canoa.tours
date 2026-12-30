import { inlineMarkdown } from '../../lib/guides/inline-markdown';
import { clockLabel, durationLabel, scheduleLabel, tourDetails, tourDetailsHref, type TourDetails } from '../tours/tours';
import { catalinaFlightNote } from '../tours/catalina';
import type { DestinationId } from '../tours/destinations';
import type { GuideContent, GuideBlock } from './guide-content';

export const planningSlug = 'cuantas-excursiones-hacer-en-punta-cana';
export const buggyGuideSlug = 'que-ropa-llevar-a-los-buggies';
const paragraph = (text: string): GuideBlock => ({ type: 'paragraph', html: inlineMarkdown(text) });
const list = (items: string[]): GuideBlock => ({ type: 'list', items: items.map(inlineMarkdown) });
const itinerary = (entries: [string, string][]): GuideBlock => ({
	type: 'list',
	items: entries.map(([label, text]) => '<strong>' + inlineMarkdown(label) + '</strong><br>' + inlineMarkdown(text)),
});
const tourLink = (tour: TourDetails) => inlineMarkdown(`[${tour.title}](${tourDetailsHref(tour)})`);

export function revisePlanning(content: GuideContent, guides: Partial<Record<DestinationId, string>>): GuideContent {
	const walk = guides['santo-domingo'];
	const reef = guides['isla-catalina'];
	const days = tourDetails.filter((tour) => tour.durationCategory === 'full-day');
	const shorts = tourDetails.filter((tour) => tour.durationCategory !== 'full-day');
	const table = (tours: TourDetails[]): GuideBlock => ({
		type: 'table',
		head: ['Excursión', 'Salidas', 'Duración y horarios'],
		rows: tours.map((tour) => [
			tourLink(tour), scheduleLabel(tour.days),
			tour.pickupFrom && tour.pickupTo && tour.returnAt
				? inlineMarkdown(`Recogida de ${clockLabel(tour.pickupFrom)} a ${clockLabel(tour.pickupTo)}. Vuelta hacia las ${clockLabel(tour.returnAt)}.`) + '<br>' + inlineMarkdown(durationLabel(tour))
				: inlineMarkdown(durationLabel(tour)),
		]),
	});
	return {
		...content,
		answer: 'En una semana en Punta Cana caben tres excursiones sin renunciar a la playa del hotel. Reserva dos de día completo y una de medio día. Si además quieres salir de noche, elige una fecha que te permita dormir hasta tarde al día siguiente.',
		sections: [
			{
				title: 'Planes para 5, 7 o 10 días en Punta Cana',
				blocks: [
					paragraph('Cuenta las mañanas en las que te despertarás en el hotel sin tener que ir al aeropuerto. Un viaje de siete días y seis noches te deja cinco días enteros. Si has reservado siete noches, tendrás uno más.'),
					itinerary([
						['5 días', '**Dos excursiones en tres días completos.** Dedica el primero a [Isla Saona en catamarán](/isla-saona/catamaran), pasa el segundo en el hotel y reserva la tercera mañana para los [buggies de Macao](/aventura-punta-cana/buggies). Si esa mañana cae en domingo, intercambia las dos salidas.'],
						['7 días', `**Tres excursiones en cinco días completos.** Combina Samaná, una mañana de buggies y Saona. Te quedan dos días enteros de hotel. Si te interesa la historia, cambia Samaná por [Santo Domingo](/santo-domingo#comparar) y recorre ${walk ? `[la Zona Colonial a pie](${walk})` : 'la Zona Colonial a pie'}.`],
						['10 días', '**Cuatro excursiones en ocho días completos.** Alterna [Samaná](/samana#comparar), Santo Domingo y [snorkel en Isla Catalina](/isla-catalina/snorkel) con días de descanso. Añade una salida corta en Bávaro. Aún te quedan cuatro días enteros para disfrutar del hotel o mover una excursión si cambia el tiempo.'],
					]),
					paragraph('Si te hace especial ilusión una salida, mira primero qué días se ofrece. Es más fácil mover una tarde de piscina que encontrar otro barco a Samaná. Después [compara las excursiones desde tu hotel](/excursiones).'),
				],
			},
			{
				title: 'Una semana de miércoles a martes',
				blocks: [
					itinerary([
						['Miércoles', 'Llegada al hotel. Deja la mochila preparada y confirma el punto de recogida antes de acostarte.'],
						['Jueves', `[Cruce en barco a Samaná](/samana/cayo-levantado-el-limon) para visitar la cascada El Limón y Cayo Levantado.${guides.samana ? ` Mira [cómo se reparte el día en Samaná](${guides.samana}).` : ''}`],
						['Viernes', 'Desayuno sin despertador y día de playa en el hotel.'],
						['Sábado', '[Buggies en Macao](/aventura-punta-cana/buggies) o [fiesta en barco](/fiesta-punta-cana/party-boat) con snorkel en Bávaro.'],
						['Domingo', '[Saona VIP 4 Playas](/isla-saona/vip-4-playas) para pasar más de seis horas en la playa. Si te hace ilusión ir en catamarán, elige la salida clásica.'],
						['Lunes', 'Día libre. Si hay que mover una salida, pregunta qué fechas tienen plazas.'],
						['Martes', 'Salida del hotel y traslado al aeropuerto.'],
					]),
					paragraph('¿Llegas el miércoles por la noche? Deja el jueves libre, pasa Samaná al sábado y cambia la salida corta al viernes. Si prefieres evitar dos madrugones seguidos, mueve Saona al lunes y confirma que haya plazas.'),
				],
			},
			{
				title: 'Qué días salen las excursiones de día completo',
				blocks: [
					paragraph('Fíjate en la hora de regreso si tienes una cena reservada. Incluso sin salir en barco, el [safari de cacao y café](/aventura-punta-cana/safari) ocupa el día completo. Las horas de recogida y regreso son orientativas y dependen del hotel.'),
					table(days),
					paragraph(reef ? `Si dudas entre [snorkel y buceo en Catalina](${reef}), ten en cuenta la fecha de tu vuelo. ${catalinaFlightNote}` : catalinaFlightNote),
					paragraph('Si el tiempo obliga a aplazar una excursión, la siguiente salida puede quedar fuera de tu viaje. Revisa las [condiciones de cambio y cancelación](/cancelaciones) antes de elegir fecha.'),
				],
			},
			{
				title: 'Cómo combinar mañana, tarde y noche',
				blocks: [
					paragraph('Para tener la tarde libre, comprueba el turno y cuánto dura el traslado. A las tres horas del barco en Bávaro tienes que sumar el trayecto de ida y vuelta desde tu hotel. Si sales a Coco Bongo o Imagine, cuenta con volver de madrugada.'),
					table(shorts),
					paragraph('Puedes [comparar los planes de fiesta](/fiesta-punta-cana#comparar) o [elegir una actividad de medio día](/aventura-punta-cana#comparar) según la edad de los viajeros.'),
				],
			},
		],
		faqs: [
			{ question: '¿Qué excursión elijo si solo tengo un día?', answer: 'Si quieres pasar la mayor parte del día en la playa, elige Saona VIP. Para navegar en catamarán, mira la salida clásica a Saona. Si prefieres callejear, reserva Santo Domingo.' },
			{ question: '¿Puedo hacer dos excursiones el mismo día?', answer: 'Una salida corta de mañana puede encajar con un espectáculo nocturno. Antes de pagar, compara la hora de regreso al hotel con la siguiente recogida y deja tiempo para comer y cambiarte.' },
			{ question: '¿Cuánto margen dejo antes del vuelo?', answer: 'Deja libre el día del vuelo. ' + catalinaFlightNote },
			{ question: '¿Cuántas excursiones hago con niños?', answer: 'Empieza por una de día completo y una salida corta. Comprueba en cada ficha la edad para participar, que puede ser distinta de la edad para conducir.' },
		],
	};
}

export function reviseBuggyGuide(content: GuideContent): GuideContent {
	const stops = new Map([
		['buggies', 'Playa Macao y un cenote en Atabey Park o en la Cueva Macao'],
		['buggies-predator', 'Playa Macao y el cenote de la Cueva Macao'],
		['buggies-bayahibe', 'Cañaverales y bateyes de Benerito'],
	]);
	const routes = tourDetails.flatMap((tour) => {
		const route = stops.get(tour.tour.slug);
		if (!tour.productKey.startsWith('aventura/buggies') || !route) return [];
		return [[tourLink(tour), route, tour.tour.slug === 'buggies-bayahibe' ? 'Pañuelo de repuesto' : 'Bañador y toalla']];
	});
	if (routes.length === 0) return content;
	return {
		...content,
		answer: 'Sal del hotel con una camiseta vieja, un pantalón cómodo y unas zapatillas cerradas que puedas mojar. Si vas a Macao, ponte el bañador debajo. Guarda la ropa limpia en una bolsa cerrada para que siga seca aunque la mochila acabe salpicada de barro.',
		sections: [
			{
				title: 'Qué llevar en la mochila',
				blocks: [
					list([
						'Gafas ajustadas y pañuelo para el polvo, un juego por persona.',
						'Protector solar y funda impermeable para el móvil.',
						'Camiseta, pantalón, ropa interior y calcetines secos.',
						'Calzado de repuesto para la vuelta.',
						'Una bolsa para la muda limpia y otra para la ropa sucia.',
						'Para Macao, bañador y toalla.',
						'Si vas a conducir, lleva tu licencia. Si quieres comprar algo en el rancho, guarda algo de efectivo.',
					]),
					paragraph('Deja las gafas y el pañuelo arriba del todo. Cuando llegues al rancho podrás sacarlos sin abrir la bolsa de la ropa limpia. Si viajas con niños, prueba en el hotel que las gafas les queden bien al girar la cabeza.'),
				],
			},
			{
				title: 'Qué cambia entre Macao y Bayahíbe',
				blocks: [
					paragraph('En **Macao** puedes bañarte dos veces, en la playa y en agua dulce. Si te apetece hacer las dos paradas, lleva encima del bañador una camiseta ligera que se seque pronto. Reserva la muda para el final.'),
					{ type: 'table', head: ['Ruta', 'Por dónde pasas', 'Qué llevar'], rows: routes },
					paragraph('Si duermes en **Bayahíbe o Dominicus**, la ruta local sale del rancho de Benerito. Solo el quad llega al río Chavón y no hay un baño programado. Puedes dejar el bañador en el hotel.'),
					paragraph('En Macao, [compara el 4×4 y el Predator](/aventura-punta-cana#comparar) para elegir el vehículo. Con el 4×4, el guía elige el cenote según la afluencia. Si quieres visitar la Cueva Macao en concreto, figura en la ruta del Predator.'),
				],
			},
			{
				title: 'Si llueve antes de salir',
				blocks: [
					paragraph('Después de la lluvia, las salpicaduras pueden llegar hasta el asiento del acompañante. Los dos vais a agradecer llevar ropa oscura y de secado rápido. Evita los vaqueros gruesos, que pesan y tardan en secarse cuando se empapan.'),
					paragraph('Si llueve en el hotel y tienes dudas sobre la salida, pregunta al equipo por el estado de los caminos antes de cambiar de planes. Si se suspende la ruta, consulta las [opciones de cambio y cancelación](/cancelaciones).'),
				],
			},
		],
		faqs: [
			{ question: '¿Puedo ir en chanclas?', answer: 'Para el buggy, usa calzado cerrado que quede sujeto al pie. Las chanclas te servirán al bajar a la playa o para volver al hotel si las zapatillas están mojadas.' },
			{ question: '¿Tengo que comprar gafas y pañuelo en el rancho?', answer: 'Puedes llevar los tuyos desde casa. Las gafas y el pañuelo aparecen en la lista de cosas que debes llevar, así que cuenta con un juego para quien conduce y otro para su acompañante.' },
			{ question: '¿Hay duchas en el rancho?', answer: 'Confirma con el equipo si tendrás dónde ducharte o cambiarte en tu salida. Lleva una toalla y una bolsa para la ropa sucia en cualquier caso.' },
		],
		tour: { destinationId: 'aventura', tourSlug: 'buggies', note: 'Consulta las paradas y el precio del buggy doble en Macao.' },
	};
}
