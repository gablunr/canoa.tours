import type { PillarContent } from './types';
import { samanaContentDate, samanaSeason, whaleAnswer } from '../tours/samana';
import { samanaGuideSlug } from '../guides/samana';
import { departureDaysOf, formatPrice, fromPriceOf, guidePath, link, pillarPath, priceFromBavaro, tourPath, toursOf } from './kit';

const routes = toursOf('samana');
const three = routes.find((tour) => tour.productKey === 'samana/3-maravillas');
const limon = routes.find((tour) => tour.productKey === 'samana/cayo-levantado-el-limon');

const season = three?.seasonal;
const featured = season?.featured ? season : undefined;
export const samanaIntro = featured
	? `${featured.label}, busca ballenas en 3 Maravillas (${formatPrice(featured.adultPrice)} por adulto) o visita la cascada El Limón. Ambas rutas pasan por Cayo Levantado.`
	: undefined;
const limonTotal = priceFromBavaro(limon);
const threeTotal = priceFromBavaro(three);
export const samanaPrices = limonTotal !== undefined && threeTotal !== undefined
	? `Las dos rutas visitan Cayo Levantado. Con recogida en Bávaro, El Limón cuesta ${formatPrice(limonTotal)} por adulto y 3 Maravillas, desde ${formatPrice(threeTotal)}.`
	: undefined;

export const pillar: PillarContent = {
	seoTitle: featured ? 'Samaná desde Punta Cana con ballenas o El Limón' : 'Excursiones a Samaná desde Punta Cana',
	heading: 'Excursiones a Samaná desde Punta Cana',
	description: samanaIntro ?? (samanaPrices
		? `${samanaPrices} Compara las paradas.`
		: `Excursiones a Samaná desde ${fromPriceOf('samana')}. Consulta las paradas, los días de salida y el precio con recogida en tu hotel.`),
	imageAlt: 'Palmeras junto al mar en Cayo Levantado',
	comparisonTitle: '¿Montaña Redonda o cascada El Limón?',
	comparisonIntro: 'Las dos rutas visitan Cayo Levantado. En 3 Maravillas vas al mirador y en la otra recorres el sendero de la cascada.',
	overviewTitle: 'Cómo es un día en Samaná',
	sections: [
		{
			title: 'Cayo Levantado, la isla Bacardí',
			blocks: [
				{ type: 'paragraph', html: 'Las dos excursiones cruzan la bahía de Samaná. En Cayo Levantado puedes nadar en la playa pública y recorrer los puestos de artesanía. Guarda una muda seca para la vuelta.' },
			],
		},
		{
			title: 'Montaña Redonda, Playa Esmeralda y la temporada de ballenas',
			blocks: [
				{ type: 'paragraph', html: `En ${three ? link(tourPath(three), 'Samaná 3 Maravillas') : '3 Maravillas'} tienes unos 90 minutos en Cayo Levantado y, fuera de temporada, cerca de una hora en Playa Esmeralda. El recorrido termina en los columpios del mirador de Montaña Redonda.` },
				{ type: 'paragraph', html: samanaSeason(three) },
			],
		},
		{
			title: 'A pie o a caballo hasta la cascada',
			blocks: [
				{ type: 'paragraph', html: `En ${limon ? link(tourPath(limon), 'Cayo Levantado y El Limón') : 'Cayo Levantado y El Limón'} embarcas en Las Cañitas rumbo a Santa Bárbara de Samaná. Para llegar a la cascada puedes caminar unos 40 minutos o ir a caballo con un cuidador. Lleva calzado cerrado que se pueda mojar.` },
				{ type: 'paragraph', html: link(guidePath(samanaGuideSlug), 'Cómo es un día en Samaná desde Punta Cana') },
			],
		},
	],
	facts: [
		{ label: 'Salidas', value: departureDaysOf('samana') },
		{ label: 'Playa en ambas rutas', value: 'Cayo Levantado' },
		...(season ? [{ label: 'Ballenas en 3 Maravillas', value: season.label }] : []),
		{ label: 'Cascada El Limón', value: 'Sendero a pie o a caballo' },
	],
	faqs: [
		{
			question: '¿Es obligatorio montar a caballo en El Limón?',
			answer: 'Puedes recorrer el sendero a pie, unos 40 minutos en cada sentido. El paseo a caballo está incluido y la propina al cuidador es voluntaria.',
		},
		{
			question: '¿Cayo Levantado e isla Bacardí son el mismo lugar?',
			answer: 'Sí. Cayo Levantado es una isla de la bahía de Samaná, a unos 5 km de la costa. Visitas la playa pública, donde hay puestos de comida y bebida. La zona privada del hotel queda fuera de la excursión.',
		},
		{
			question: '¿Se ven ballenas en estas excursiones?',
			answer: whaleAnswer(season),
		},
		{
			question: '¿Qué gastos tengo que prever además de la excursión?',
			answer: 'Elige la zona de tu hotel en el comparador para ver si la recogida tiene suplemento en cada ruta. Lleva efectivo si quieres comprar algo en el cayo.',
		},
		{
			question: '¿Qué es mejor, Samaná o Isla Saona?',
			answer: `Si buscas un día de playa y piscina natural, Isla Saona sale ${departureDaysOf('isla-saona')} desde ${fromPriceOf('isla-saona')}. Si te apetece combinar montaña y mar, en Samaná puedes combinar el cayo con una cascada o un mirador.`,
			link: { label: 'Excursiones a Isla Saona', href: pillarPath('isla-saona') },
		},
		{
			question: '¿En qué momento del viaje conviene hacer Samaná?',
			answer: `Reserva para los primeros días. Hay salidas ${departureDaysOf('samana')}. Si el tiempo obliga a aplazar la excursión, pueden pasar varios días hasta la siguiente salida.`,
			link: { label: 'Cuántas excursiones hacer en una semana', href: guidePath('cuantas-excursiones-hacer-en-punta-cana') },
		},
	],
	cta: {
		title: '¿Quieres unirte al grupo por tu cuenta?',
		text: 'Dinos dónde te alojas y qué ruta te interesa para confirmar el punto de encuentro y la hora de llegada.',
		whatsappMessage: 'Hola, quiero ir a Samaná el [fecha]. Somos [personas] y nos hospedamos en [hotel]. ¿Dónde podemos unirnos al grupo?',
	},
	updatedAt: samanaContentDate,
};
