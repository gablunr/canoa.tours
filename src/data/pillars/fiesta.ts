import { sharedFamilyFare } from '../../lib/booking/family-fare';
import { fiestaContentDate } from '../tours/fiesta';
import type { PillarContent } from './types';
import {
	formatPrice,
	guideNavLink,
	publishedPath,
	link,
	pillarPath,
	routes,
	scheduleWhen,
	tourOf,
	tourPath,
	weekdayRows,
} from './kit';

const coco = tourOf('fiesta/coco-bongo');
const imagine = tourOf('fiesta/imagine-cave');
const boat = tourOf('fiesta/party-boat');
const cocoGuide = publishedPath('que-saber-antes-de-ir-a-coco-bongo');
const planningGuide = publishedPath('cuantas-excursiones-hacer-en-punta-cana');
const sameNight = coco.days.filter((day) => boat.days.includes(day));

export const fiestaAnswer = `El barco de día admite niños. Para Coco Bongo e Imagine hay que tener 18 años. La entrada a Imagine cuesta ${formatPrice(imagine.price)} por persona sin traslado.`;

export const pillar: PillarContent = {
	seoTitle: 'Dónde salir de fiesta en Punta Cana',
	description: '¿Fiesta en barco de día, espectáculo en Coco Bongo o baile en Imagine Cave? Compara precios, horarios, bebidas y traslados desde tu hotel.',
	heading: 'Dónde salir de fiesta en Punta Cana',
	imageAlt: 'Público bailando en una discoteca con luces moradas y bolas de espejos',
	comparisonTitle: 'Coco Bongo, Imagine o fiesta en barco',
	comparisonIntro: 'Elige la zona de tu hotel para comparar precios con transporte y ver qué bebidas incluye cada entrada.',
	overviewTitle: 'Dónde bailar de día y de noche en Bávaro',
	sections: [
		{
			title: 'Qué días sale cada excursión con Canoa',
			blocks: [
				{
					type: 'paragraph',
					html: 'Estos son los días habituales de cada actividad. Consulta la fecha en cada excursión para ver si quedan plazas.',
				},
				{ type: 'table', head: ['Día', 'Salidas de Canoa'], rows: weekdayRows('fiesta') },
			],
		},
		{
			title: 'Qué incluye cada entrada',
			blocks: [
				{
					type: 'list',
					items: [
						`${link(tourPath(coco), 'Coco Bongo en Downtown Punta Cana')}. Con la entrada Open Bar ves el espectáculo desde la pista. Incluye barra libre nacional y traslado de ida y vuelta desde los hoteles de Punta Cana.`,
						`${link(tourPath(imagine), 'Imagine Cave')}. Discoteca en una cueva con barra libre nacional. Puedes ir por tu cuenta o pagar el traslado desde Playa Bávaro o Cabeza de Toro.`,
						`${link(tourPath(boat), 'Party boat en Bávaro')}. Tres horas de música, barra libre, snorkel y baño en la piscina natural. El precio base es desde el embarque en Playa Bávaro. Puedes añadir transporte desde Playa Bávaro o Uvero Alto.`,
					],
				},
				{
					type: 'paragraph',
					html: `Si necesitas transporte, ${link(routes.pickupZones, 'busca la zona de tu hotel')} antes de comparar los precios.`,
				},
			],
		},
		{
			title: 'Qué ropa llevar según el plan',
			blocks: [
				{
					type: 'paragraph',
					html: `Para las discotecas, lleva ropa seca y calzado cómodo para bailar.${cocoGuide ? ` Si eliges el espectáculo, revisa ${link(cocoGuide, 'qué llevar a Coco Bongo y cómo volver al hotel')}.` : ''}`,
				},
				{
					type: 'paragraph',
					html: 'Para el barco, ponte el traje de baño debajo de la ropa y lleva una toalla y una camiseta seca para la vuelta. Guarda el móvil en una funda impermeable.',
				},
			],
		},
		{
			title: 'Si tienes una excursión a primera hora',
			blocks: [
				{
					type: 'paragraph',
					html: `Si madrugas al día siguiente, elige el barco de día o una ${link(pillarPath('aventura'), 'excursión de aventura')} de medio día. De las discotecas vuelves de madrugada, así que evita reservar una salida temprana para el día siguiente.${planningGuide ? ` Aquí tienes ${link(planningGuide, 'planes para 5, 7 y 10 días en Punta Cana')}.` : ''}`,
				},
			],
		},
	],
	facts: [
		{ label: 'Coco Bongo', value: 'Espectáculo en Downtown Punta Cana' },
		{ label: 'Imagine', value: 'Discoteca en una cueva natural' },
		{ label: 'Party boat', value: 'Fiesta de día con snorkel en Bávaro' },
		{ label: 'Edad mínima', value: 'Discotecas desde 18 años. Barco para todas las edades' },
		{ label: 'Documento', value: 'Documento oficial vigente con foto en las discotecas' },
	],
	faqs: [
		{
			question: '¿Cuánto pagan los niños en el Party Boat?',
			answer: sharedFamilyFare(boat)
				? `Los niños pagan lo mismo que los adultos: ${formatPrice(boat.price)} por persona desde el embarque. Si eliges recogida, el suplemento de tu zona se aplica también a los niños. Los bebés viajan gratis. Indícalos al reservar.`
				: 'Selecciona la zona de recogida y el número de niños en la reserva para ver el total. Los bebés viajan gratis.',
			link: { href: tourPath(boat), label: 'Ver precios y recogidas del Party Boat' },
		},
		{
			question: '¿Qué diferencia hay entre Coco Bongo e Imagine?',
			answer: 'En Coco Bongo ves números de acrobacia y música en directo entre los ratos de baile. En Imagine vas a bailar en la cueva. Si quieres ver a un DJ concreto, pregunta por la fecha del evento antes de comprar la entrada.',
			link: { href: tourPath(imagine), label: 'Ver las fechas de Imagine Cave' },
		},
		{
			question: '¿A qué hora estoy de vuelta en el hotel?',
			answer: 'La hora depende de tu hotel y del día. Si contratas el traslado, comprueba cuándo sale el transporte de vuelta. En las discotecas puede salir antes del cierre.',
			link: guideNavLink('que-saber-antes-de-ir-a-coco-bongo', 'Horarios y traslado de vuelta de Coco Bongo'),
		},
		{
			question: '¿Puedo ir al party boat y a Coco Bongo el mismo día?',
			answer: sameNight.length
				? `Ambas salidas coinciden ${scheduleWhen(sameNight)}. Deja tiempo para volver de la playa, cambiarte y llegar a la recogida de Coco Bongo. Antes de reservar, consúltanos los horarios de tu hotel para esa fecha.`
				: 'Las salidas de Canoa para estas dos actividades son en días distintos.',
		},
		{
			question: '¿Qué ocurre si el barco no puede salir por el estado del mar?',
			answer: 'La reserva se mueve a la siguiente salida disponible. Si te quedan pocos días en Punta Cana, comprueba cuándo vuelve a salir el barco y qué cubre tu seguro de cancelación.',
			link: { href: routes.cancellations, label: 'Cambios por mal tiempo y cancelaciones' },
		},
	],
	faqTitle: 'Preguntas frecuentes sobre la fiesta en Punta Cana',
	cta: {
		title: '¿Qué día tienes libre?',
		text: 'Dinos dónde te hospedas y qué fechas te vienen bien. Te ayudamos a cuadrar la salida y el regreso al hotel.',
		whatsappMessage: 'Hola, quiero salir de fiesta en Punta Cana el [fecha]. ¿Qué opciones tengo desde mi hotel?',
	},
	updatedAt: fiestaContentDate,
};
