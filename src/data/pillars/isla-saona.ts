import { pickupSummary } from '../tours/tours';
import { saonaContentDate, saonaPortDeadline, vipPassengers } from '../tours/saona';
import { guideRevision } from '../guides/guides';
import { islandGuideSlug } from '../guides/island-route';
import type { PillarContent } from './types';
import {
	clockLabel,
	departurePorts,
	distanceLabel,
	formatPrice,
	fromPriceOf,
	publishedPath,
	link,
	pillarPath,
	priceFromBavaro,
	routes,
	tourPath,
	toursOf,
} from './kit';

const port = departurePorts.saona.port;
const tours = toursOf('isla-saona');
const catamaran = tours.find((tour) => tour.productKey === 'isla-saona/catamaran');
const vip = tours.find((tour) => tour.productKey === 'isla-saona/vip-4-playas');
const firstClass = tours.find((tour) => tour.productKey === 'isla-saona/first-class');
const privateBoat = tours.find((tour) => tour.productKey === 'isla-saona/privada');
const bavaroPrices = tours.map(priceFromBavaro).filter((price) => price !== undefined);
const tourCount = tours.length === 4 ? 'cuatro excursiones' : 'excursiones';
const packingGuide = publishedPath('que-llevar-a-isla-saona');
const islandGuideHref = publishedPath(islandGuideSlug);
const islandComparison = islandGuideHref
	? ` Si te interesa el snorkel, ${link(islandGuideHref, 'compara las paradas de Saona y Catalina')}.`
	: '';
const vipDifference = vip && catamaran && vip.price > catamaran.price
	? ` Sin traslado, son ${formatPrice(vip.price - catamaran.price)} más por adulto que en catamarán.`
	: '';

const choices = [
	catamaran && `En el ${link(tourPath(catamaran), 'catamarán')} vas con música a bordo y vuelves en lancha. Es la opción más económica para pasar unas horas en una misma playa.`,
	vip && `La ${link(tourPath(vip), 'VIP 4 Playas')} recorre tres playas y la piscina natural. Son más de seis horas de playa en total. En la lancha viajan hasta ${vipPassengers} personas.${vipDifference}`,
	firstClass && `En ${link(tourPath(firstClass), 'First Class')} tienes una zona reservada en el catamarán y una tumbona en la playa. Te sirven el almuerzo en la mesa.`,
	privateBoat && `Con la ${link(tourPath(privateBoat), 'lancha privada')} decides dónde parar y cuánto tiempo quedarte. La lancha cuesta ${formatPrice(privateBoat.price)} ${privateBoat.priceUnit}. ${pickupSummary(privateBoat)}`,
].filter((choice): choice is string => Boolean(choice));

const allInclude = (pattern: RegExp) => tours.every((details) => details.includes.some((item) => pattern.test(item)));
const poolStop = allInclude(/piscina natural/i) ? 'Todas nuestras excursiones a Saona paran allí' : 'Varias de nuestras excursiones a Saona paran allí';
const parkEntry = allInclude(/entrada al parque/i)
	? 'En nuestras excursiones, el barco y la entrada ya van incluidos'
	: 'En nuestras excursiones, el barco ya va incluido';

export const pillar: PillarContent = {
	seoTitle: `Isla Saona desde Punta Cana y ${port}`,
	heading: `Excursiones a Isla Saona desde Punta Cana y ${port}`,
	description: bavaroPrices.length
		? `Compara ${tourCount} a Isla Saona. Desde ${fromPriceOf('isla-saona')} por adulto en el puerto de ${port} o ${formatPrice(Math.min(...bavaroPrices))} con recogida en Bávaro. Elige barco y día de salida.`
		: `Compara excursiones a Isla Saona desde ${fromPriceOf('isla-saona')} en el puerto de ${port}. Elige barco y día de salida.`,
	imageAlt: 'Agua clara y poco profunda junto a una playa de arena blanca con palmeras inclinadas',
	comparisonTitle: '¿Cuánto cuesta ir a Isla Saona?',
	overviewTitle: 'Qué excursión a Isla Saona elegir',
	sections: [
		{
			title: '¿Catamarán o lancha?',
			blocks: [{ type: 'list', items: choices }],
		},
		{
			title: `Cómo llegar al puerto de ${port} desde Punta Cana`,
			blocks: [
				{
					type: 'paragraph',
					html: `El puerto de ${port} está a unos ${distanceLabel(departurePorts.saona)} de Punta Cana. Desde Bávaro el trayecto en autobús dura alrededor de hora y media. Busca tu hotel en las ${link(routes.pickupZones, 'zonas de recogida')} y ${link(`${pillarPath('isla-saona')}#comparar`, 'compara los precios por zona')}. La hora de recogida aparece en tu boleto. El ${link(routes.howToBook, 'depósito de la reserva')} se descuenta del total.`,
				},
			],
		},
		{
			title: 'Cuánto tiempo pasas en la playa',
			blocks: [
				{
					type: 'paragraph',
					html: catamaran
						? `En la excursión en catamarán tienes unas tres horas y media en total entre la playa y la piscina natural. La ida dura entre una hora y media y dos horas. Almuerzas en la isla y paras en la piscina natural al volver en lancha.${islandComparison}`
						: `El tiempo de playa depende de las paradas de cada excursión. Consulta el itinerario de tu salida para saber cuánto tiempo tendrás para bañarte y almorzar.${islandComparison}`,
				},
				{
					type: 'paragraph',
					html: catamaran
						? `Para el catamarán, calcula la recogida entre las ${clockLabel(catamaran.pickupFrom)} y las ${clockLabel(catamaran.pickupTo)} y el regreso al hotel hacia las ${clockLabel(catamaran.returnAt)}. Los horarios son orientativos y pueden variar según el hotel, el tráfico y el estado del mar. La hora de recogida confirmada aparece en tu boleto.`
						: 'Los horarios varían según la excursión, el hotel y el estado del mar. La hora de recogida confirmada aparece en tu boleto.',
				},
			],
		},
		{
			title: 'Qué llevar y cuándo ir',
			blocks: [
				{
					type: 'paragraph',
					html: packingGuide
						? `Lleva efectivo para los extras y revisa la lista de ${link(packingGuide, 'qué llevar a Isla Saona')} antes de salir del hotel.`
						: 'Lleva efectivo para los extras.',
				},
				{
					type: 'paragraph',
					html: `En Navidad y Semana Santa conviene reservar con antelación. Si puedes, elige una fecha al principio de tu viaje para tener margen si el mal tiempo obliga a cambiar el día. Revisa las ${link(routes.cancellations, 'condiciones de cambios y cancelaciones')} antes de pagar.`,
				},
			],
		},
		{
			title: 'Dónde está Isla Saona',
			blocks: [
				{
					type: 'paragraph',
					html: 'Isla Saona forma parte del Parque Nacional Cotubanamá, el antiguo Parque Nacional del Este. El canal de Catuano la separa de la costa y solo se llega en barco. En la isla está Mano Juan, un pueblo de pescadores con casas de madera pintadas.',
				},
			],
		},
	],
	facts: [
		{ label: 'Superficie', value: '110 km²' },
		{ label: 'Distancia por mar', value: `19 km desde ${port}` },
		{ label: 'Meses más secos', value: 'De diciembre a abril' },
		{ label: 'Temporada de huracanes', value: 'De junio a noviembre' },
	],
	faqs: [
		{
			question: '¿A qué hora debo llegar al puerto de Bayahíbe?',
			answer: `Si vas por tu cuenta en una excursión compartida, llega al puerto a más tardar a las ${saonaPortDeadline} de la mañana. La lancha privada tiene su propio horario. Si te recogemos en el hotel, consulta la hora de tu boleto.`,
		},
		{
			question: '¿Dónde está la piscina natural y se pueden tocar las estrellas de mar?',
			answer: `Es un banco de arena en el canal de Catuano, frente a la playa de Palmilla. ${poolStop}. Si ves estrellas de mar, obsérvalas sin tocarlas ni sacarlas del agua.`,
		},
		{
			question: '¿Cuál se mueve menos, el catamarán o la lancha?',
			answer: 'El catamarán suele ser más estable. La lancha rápida puede dar saltos con el oleaje. Revisa los dos trayectos al elegir, porque algunas excursiones combinan ambos barcos.',
		},
		{
			question: '¿Hay sargazo en Isla Saona?',
			answer: `Puede haber sargazo tanto en Saona como en ${port}. La cantidad cambia de una playa a otra con el viento y las corrientes. Si te preocupa, pregúntanos cómo están las playas cerca de tu fecha de salida.`,
		},
		{
			question: '¿Isla Saona o Isla Catalina?',
			answer: `Saona tiene playas largas y la piscina natural, con embarque en ${port}. Si tu prioridad es el snorkel o el buceo, compara las excursiones a Isla Catalina, que salen de ${departurePorts.catalina.port} desde ${fromPriceOf('isla-catalina')}.`,
			link: { label: 'Excursiones a Isla Catalina', href: pillarPath('isla-catalina') },
		},
		{
			question: '¿Se puede ir a Isla Saona sin excursión?',
			answer: `Sí. En ${port} hay lanchas que cruzan a la isla y la entrada al parque nacional se paga aparte. ${parkEntry}.`,
		},
	],
	cta: {
		title: '¿Qué excursión te conviene?',
		text: 'Dinos tu hotel, la fecha y cuántos viajan. Te ayudamos a elegir el barco y a calcular el precio con recogida o desde el puerto.',
		whatsappMessage: 'Hola, quiero ir a Isla Saona el [fecha]. Somos [personas] y nos hospedamos en [hotel]. ¿Qué excursión nos recomiendan?',
	},
	updatedAt: new Date(Math.max(saonaContentDate.getTime(), guideRevision(islandGuideSlug)?.getTime() ?? 0)),
};
