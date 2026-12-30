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
		answer: 'Para una semana en Punta Cana, reserva dos días completos y una o dos salidas cortas. Deja un día de playa entre los madrugones y evita comprometer el día del vuelo.',
		sections: [
			{
				title: 'Planes para 5, 7 o 10 días en Punta Cana',
				blocks: [
					paragraph('Deja libres la llegada y la salida. Si llegas el miércoles y vuelves el martes, tienes cinco días enteros para repartir entre excursiones y descanso.'),
					itinerary([
						['5 días', 'Dedica uno a [Isla Saona en catamarán](/isla-saona/catamaran), descansa al siguiente y reserva medio día para los [buggies de Macao](/aventura-punta-cana/buggies).'],
						['7 días', `Elige dos salidas largas. Si te interesa la historia, cambia una de las islas por [Santo Domingo](/santo-domingo#comparar) y recorre ${walk ? `[la Zona Colonial a pie](${walk})` : 'la Zona Colonial a pie'}.`],
						['10 días', 'Puedes combinar [Samaná](/samana#comparar), Santo Domingo y [snorkel en Isla Catalina](/isla-catalina/snorkel) con días de descanso entre las tres. Reserva primero las que tengan menos días de salida.'],
					]),
					paragraph('Antes de elegir, [compara los precios desde tu hotel](/excursiones). La recogida puede cambiar el presupuesto de toda la semana.'),
				],
			},
			{
				title: 'Una semana de miércoles a martes',
				blocks: [
					itinerary([
						['Miércoles', 'Llegada y descanso.'],
						['Jueves', `[Cruce en barco a Samaná](/samana/cayo-levantado-el-limon) para visitar la cascada El Limón y Cayo Levantado.${guides.samana ? ` Mira [cómo se reparte el día en Samaná](${guides.samana}).` : ''}`],
						['Viernes', 'Día de hotel después del madrugón.'],
						['Sábado', '[Buggies en Macao](/aventura-punta-cana/buggies) o [fiesta en barco](/fiesta-punta-cana/party-boat) con snorkel en Bávaro.'],
						['Domingo', 'Isla Saona en catamarán.'],
						['Lunes', 'Día libre. Si hay que mover una salida, pregunta qué fechas tienen plazas.'],
						['Martes', 'Vuelo de vuelta.'],
					]),
				],
			},
			{
				title: 'Qué días salen las excursiones de día completo',
				blocks: [
					paragraph('También el [safari de cacao y café](/aventura-punta-cana/safari) ocupa el día completo. Los horarios son orientativos. Confirma la recogida de tu hotel antes de hacer planes para la vuelta.'),
					table(days),
					paragraph(reef ? `Si dudas entre [snorkel y buceo en Catalina](${reef}), ten en cuenta la fecha de tu vuelo. ${catalinaFlightNote}` : catalinaFlightNote),
					paragraph('Si el tiempo obliga a aplazar una excursión, la siguiente salida puede quedar fuera de tu viaje. Revisa las [condiciones de cambio y cancelación](/cancelaciones) antes de elegir fecha.'),
				],
			},
			{
				title: 'Cómo combinar mañana, tarde y noche',
				blocks: [
					paragraph('El barco de Bávaro sale de día y dura unas tres horas, sin contar el traslado. Coco Bongo e Imagine vuelven de madrugada. Después de salir de fiesta, deja libre la mañana siguiente para dormir.'),
					table(shorts),
					paragraph('Puedes [comparar los planes de fiesta](/fiesta-punta-cana#comparar) o [elegir una actividad de medio día](/aventura-punta-cana#comparar) según la edad de los viajeros.'),
				],
			},
		],
		faqs: [
			{ question: '¿Qué excursión elijo si solo tengo un día?', answer: 'Para una jornada de playa y navegación, el catamarán a Saona. Si prefieres conocer la ciudad y visitar la Zona Colonial, mira las salidas a Santo Domingo.' },
			{ question: '¿Cuánto margen dejo antes del vuelo?', answer: 'Deja libre el día del vuelo. ' + catalinaFlightNote },
			{ question: '¿Cuántas excursiones hago con niños?', answer: 'Empieza por una de día completo y una salida corta. Comprueba en cada ficha la edad para participar, que puede ser distinta de la edad para conducir.' },
		],
	};
}

export function reviseBuggyGuide(content: GuideContent): GuideContent {
	const tours = tourDetails.filter((tour) => tour.productKey.startsWith('aventura/buggies'));
	return {
		...content,
		answer: 'Ponte ropa oscura que puedas manchar y calzado cerrado. Lleva gafas, pañuelo y una muda en una bolsa limpia. Si vas a Macao, ponte el traje de baño debajo y guarda una toalla para las paradas en el cenote y la playa.',
		sections: [
			{
				title: 'Qué llevar en la mochila',
				blocks: [
					list(['Camiseta y pantalón de repuesto, incluida ropa interior.', 'Calzado cerrado que sujete el pie y pueda mojarse.', 'Gafas ajustadas y pañuelo para el polvo.', 'Protector solar y una funda para el móvil.', 'Bolsa aparte para la ropa mojada y el calzado sucio.', 'Licencia si conduces y efectivo para compras opcionales.']),
					paragraph('Guarda la muda en una bolsa cerrada dentro de la mochila. Si tienes que volver al hotel con los zapatos mojados, te vendrá bien llevar un segundo par.'),
				],
			},
			{
				title: 'Qué cambia entre Macao y Bayahíbe',
				blocks: [
					{ type: 'table', head: ['Ruta', 'Paradas', 'Qué añadir'], rows: tours.map((tour) => {
						const local = tour.tour.slug === 'buggies-bayahibe';
						return [tourLink(tour), local ? 'Cañaverales y bateyes' : 'Cenote y playa Macao', local ? 'Pañuelo de repuesto' : 'Traje de baño y toalla'];
					}) },
					paragraph('En Bayahíbe sales del rancho de Benerito. Solo en quad llegas al río Chavón y la ruta no incluye una parada de baño. En Macao, [compara el 4×4 y el Predator](/aventura-punta-cana#comparar) para elegir el vehículo.'),
				],
			},
			{
				title: 'Si llueve antes de salir',
				blocks: [paragraph('Con lluvia suele haber más barro. Deja en el hotel las prendas claras que quieras conservar y pregunta al equipo por el estado de los caminos. Si se suspende la ruta, consulta las [opciones de cambio y cancelación](/cancelaciones).')],
			},
		],
		faqs: [
			{ question: '¿Puedo ir en chanclas?', answer: 'Para conducir es preferible un zapato cerrado que quede sujeto al pie. Puedes llevar chanclas en la mochila para la playa.' },
			{ question: '¿Hay duchas en el rancho?', answer: 'Confirma con el equipo si tendrás dónde ducharte o cambiarte en tu salida. Lleva una toalla y una bolsa para la ropa sucia en cualquier caso.' },
		],
		tour: { destinationId: 'aventura', tourSlug: 'buggies', note: 'Consulta las paradas y el precio del buggy doble en Macao.' },
	};
}
