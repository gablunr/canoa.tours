import type { PillarContent } from './types';
import { guideRevision } from '../guides/guides';
import { islandGuideSlug } from '../guides/island-route';
import { baptismAnswer, catalinaContentDate, catalinaFlightNote, catalinaPrices, sharedBoatAnswer } from '../tours/catalina';
import { departurePorts, fromPriceOf, guideParagraph, publishedPath, link, pillarPath, routes, tourPath, toursOf } from './kit';

const port = departurePorts.catalina.port;
const tours = toursOf('isla-catalina');
const snorkel = tours.find((tour) => tour.productKey === 'isla-catalina/snorkel');
const dive = tours.find((tour) => tour.productKey === 'isla-catalina/buceo');
const islandGuideHref = publishedPath(islandGuideSlug);
const islandComparison = islandGuideHref
	? ` Si prefieres pasar más tiempo en la arena, mira ${link(islandGuideHref, 'cómo se reparte el día en Catalina y en Saona')}.`
	: '';

export const pillar: PillarContent = {
	seoTitle: 'Excursiones a Isla Catalina desde Punta Cana',
	heading: 'Excursiones a Isla Catalina desde Punta Cana',
	description: snorkel && dive
		? catalinaPrices(snorkel, dive)
		: `Excursiones a Isla Catalina desde ${fromPriceOf('isla-catalina')} por adulto. Consulta las salidas desde el río ${port} y el traslado desde tu hotel.`,
	imageAlt: 'Persona haciendo snorkel bajo el agua azul',
	comparisonTitle: 'Snorkel o buceo en Isla Catalina',
	comparisonIntro: `Elige la zona de tu hotel para comparar los precios con traslado al río ${port}.`,
	overviewTitle: 'Cómo es la excursión a Isla Catalina',
	sections: [
		{
			title: 'Qué se ve en El Acuario y La Pared',
			blocks: [
				{
					type: 'paragraph',
					html: `La parada de ${snorkel ? link(tourPath(snorkel), 'snorkel') : 'snorkel'} es en El Acuario. Durante una hora y media puedes ver los corales y los bancos de peces desde la superficie. El fondo está a entre 3 y 6 metros de profundidad.`,
				},
				{
					type: 'paragraph',
					html: `Si eliges ${dive ? link(tourPath(dive), 'buceo con instructor') : 'buceo con instructor'}, haces dos inmersiones. Una en El Muro, también llamado La Pared, donde el fondo cae hacia aguas profundas, y otra en El Acuario. El instructor adapta la profundidad a tu experiencia.`,
				},
				...guideParagraph('snorkel-o-buceo-en-isla-catalina', 'Snorkel o buceo en Catalina si es tu primera vez o viajas con niños'),
			],
		},
		{
			title: 'Cuándo tienes tiempo para la playa',
			blocks: [
				{
					type: 'paragraph',
					html: `Al terminar el snorkel o las dos inmersiones desembarcas en la playa de Isla Catalina. Allí te espera un buffet dominicano y tienes tiempo para nadar o descansar en una tumbona.${islandComparison}`,
				},
			],
		},
		{
			title: `Del hotel al embarque en el río ${port}`,
			blocks: [
				{
					type: 'paragraph',
					html: `Desde Punta Cana vas en autobús hasta el río ${port}, donde embarcas rumbo a la isla. El precio del traslado depende de tu ${link(routes.pickupZones, 'zona de recogida')}. Si vas por tu cuenta, confirma el muelle y la hora límite antes de reservar.`,
				},
			],
		},
	],
	facts: [
		{ label: 'Embarque', value: port },
		{ label: 'Snorkel', value: 'El Acuario' },
		{ label: 'Buceo', value: 'Dos inmersiones en El Muro y El Acuario' },
		{ label: 'Almuerzo', value: 'Buffet en la isla' },
	],
	faqs: [
		{
			question: '¿Puedo hacer un bautismo sin certificado?',
			answer: dive ? baptismAnswer(dive) : 'Consulta por WhatsApp si hay bautismos disponibles para tu fecha.',
			...(dive && { link: { href: tourPath(dive), label: 'Ver las dos inmersiones y consultar el bautismo' } }),
		},
		{
			question: '¿Hace falta saber nadar para hacer snorkel?',
			answer: 'Antes de reservar, consulta con el guía el nivel de natación que pide para entrar al agua. El equipo incluye chaleco. Si prefieres quedarte en el barco, consulta si es posible para tu fecha.',
			...(snorkel && { link: { href: tourPath(snorkel), label: 'Qué incluye el snorkel en El Acuario' } }),
		},
		{
			question: '¿Podemos combinar snorkel y buceo en el mismo grupo?',
			answer: sharedBoatAnswer,
		},
		{
			question: '¿Cuánto margen dejo entre el buceo y mi vuelo?',
			answer: catalinaFlightNote,
		},
		{
			question: '¿Qué llevo a Isla Catalina?',
			answer: 'Traje de baño, toalla, una camiseta para el agua, protector solar y algo de efectivo para extras. Si vas a bucear, lleva tu certificado si lo tienes y algo de abrigo para el barco.',
		},
		{
			question: '¿Isla Catalina o Isla Saona?',
			answer: `Elige Catalina si quieres dedicar la mañana al snorkel o bucear con instructor. Si prefieres un día de playa y piscina natural, las excursiones a Saona salen de ${departurePorts.saona.port} desde ${fromPriceOf('isla-saona')}.`,
			link: { label: 'Excursiones a Isla Saona', href: pillarPath('isla-saona') },
		},
	],
	cta: {
		title: `¿Vas por tu cuenta al río ${port}?`,
		text: 'Dinos tu fecha y si quieres hacer snorkel o buceo. Te confirmamos dónde embarcar y a qué hora llegar.',
		whatsappMessage: 'Hola, quiero ir a Isla Catalina el [fecha] sin traslado desde el hotel. ¿Dónde y a qué hora tengo que presentarme?',
	},
	updatedAt: new Date(Math.max(catalinaContentDate.getTime(), guideRevision(islandGuideSlug)?.getTime() ?? 0)),
};
