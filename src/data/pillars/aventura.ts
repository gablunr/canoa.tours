import { adventureContentDate } from '../tours/aventura';
import type { PillarContent } from './types';
import { formatPrice, guidePath, link, pillarPath, tourOf, tourPath, toursOf } from './kit';

const buggies = tourOf('aventura/buggies');
const predator = tourOf('aventura/buggies-predator');
const speedBoat = tourOf('aventura/speed-boat');
const local = toursOf('aventura').find(({ tour }) => tour.slug === 'buggies-bayahibe');
const parasailing = toursOf('aventura').find(({ tour }) => tour.slug === 'parasailing');
const seaquarium = toursOf('aventura').find(({ tour }) => tour.slug === 'seaquarium');

const whereRows = toursOf('aventura').map((details) => [
	link(tourPath(details), details.title),
	details.tour.slug === 'safari' ? 'En camión por Higüey y Anamuya' : details.meetingPoint,
]);

export const pillar: PillarContent = {
	seoTitle: 'Excursiones de aventura en Punta Cana',
	description: 'Compara buggies en Macao, safari, parasailing y salidas en lancha. Elige la zona de tu hotel y calcula cuánto paga el grupo con recogida.',
	heading: 'Excursiones de aventura en Punta Cana',
	imageAlt: 'Cuatrimoto levantando barro en un camino de tierra',
	comparisonTitle: 'Qué excursión de aventura elegir',
	overviewTitle: '¿Prefieres conducir, recorrer el campo o salir al mar?',
	sections: [
		{
			title: 'Dónde se hace cada una',
			blocks: [
				{ type: 'paragraph', html: `Si te gusta conducir, elige entre la ruta en buggy por tierra y la ${link(tourPath(speedBoat), 'lancha rápida en Bávaro')}. Si prefieres ir de pasajero, el safari te lleva en camión hasta una plantación de café y cacao. Para ver la costa desde el aire, elige ${parasailing ? link(tourPath(parasailing), 'parasailing en Bávaro') : 'parasailing'}. Con ${seaquarium ? link(tourPath(seaquarium), 'Seaquarium') : 'Seaquarium'} caminas bajo el agua con casco.` },
				{ type: 'table', head: ['Excursión', 'Dónde se hace'], rows: whereRows },
			],
		},
		{
			title: 'Macao o Bayahíbe',
			blocks: [
				{
					type: 'paragraph',
					html: `Desde Bávaro, Arena Gorda, Macao o Uvero Alto, el 4×4 y el Predator incluyen recogida para ir a Macao. Hay tiempo para bañarse en la playa y en un cenote.`,
				},
				{
					type: 'paragraph',
					html: `Si duermes en Bayahíbe o Dominicus, la ${local ? link(tourPath(local), 'ruta en buggy o quad por Benerito') : 'ruta de Benerito'} incluye el traslado desde tu hotel. Allí eliges buggy o quad para recorrer los cañaverales. Solo el quad llega al río Chavón.`,
				},
			],
		},
		{
			title: '¿Buggy 4×4 o Predator en Macao?',
			blocks: [
				{
					type: 'paragraph',
					html: `El ${link(tourPath(buggies), 'buggy 4×4')} y el ${link(tourPath(predator), 'buggy Predator')} paran en playa Macao y en un rancho. El Predator tiene más potencia y cuesta ${formatPrice(predator.price - buggies.price)} más por vehículo.`,
				},
				{
					type: 'paragraph',
					html: 'El precio en línea es por buggy doble. Los familiares de cuatro plazas se reservan por consulta. Si viajas solo o el grupo es impar, pregunta si puedes compartir o cuánto cuesta ir en uno individual.',
				},
			],
		},
		{
			title: 'Qué ropa llevar',
			blocks: [
				{ type: 'paragraph', html: link(guidePath('que-ropa-llevar-a-los-buggies'), 'Qué ropa y calzado llevar a los buggies en Punta Cana') },
				{
					type: 'paragraph',
					html: 'A los buggies ve con ropa que no te importe manchar y calzado cerrado, porque vuelves lleno de barro. Lleva el traje de baño puesto para la cueva, una muda limpia en una bolsa y gafas de sol. Lleva tu propio pañuelo para el polvo, especialmente en Bayahíbe.',
				},
				{
					type: 'paragraph',
					html: 'En las de mar basta el traje de baño, gafas de sol con cinta para que no se las lleve el viento y protector solar biodegradable, por el arrecife. Al safari, ropa cómoda, toalla y algo de efectivo si quieres comprar café o cacao.',
				},
			],
		},
		{
			title: 'Cuándo hacer excursiones de aventura en Punta Cana',
			blocks: [
				{
					type: 'paragraph',
					html: 'De diciembre a abril es la época más seca y en los caminos hay más polvo, así que el pañuelo se agradece. De mayo a noviembre llueve más, casi siempre en chaparrones cortos, y los buggies vuelven con más barro. La temporada de huracanes va del 1 de junio al 30 de noviembre, con más actividad de agosto a octubre.',
				},
				{
					type: 'paragraph',
					html: `Para repartir la semana entre medios días y días completos, en ${link(guidePath('cuantas-excursiones-hacer-en-punta-cana'), 'cuántas excursiones hacer en una semana')} hay un plan para cada duración.`,
				},
			],
		},
	],
	facts: [
		{ label: 'Dónde se hacen', value: 'Macao, Bávaro, Higüey y Bayahíbe' },
		{ label: 'Buggy', value: 'Precio por vehículo de dos plazas' },
		{ label: 'Meses más secos', value: 'De diciembre a abril' },
		{ label: 'Temporada de huracanes', value: 'De junio a noviembre' },
	],
	faqs: [
		{
			question: '¿Hace falta licencia para conducir el buggy o la lancha?',
			answer: 'Para la lancha puedes salir con las instrucciones del guía sin licencia náutica. Para el buggy, confirma los requisitos del conductor antes de reservar.',
		},
		{
			question: '¿Puedo hacer dos excursiones de aventura en Punta Cana el mismo día?',
			answer: 'El safari ocupa unas ocho horas. Para combinar una ruta corta en buggy con el party boat, necesitamos comprobar los dos turnos y los traslados desde tu hotel antes de reservar.',
			link: { label: 'Excursiones de fiesta', href: pillarPath('fiesta') },
		},
		{
			question: '¿Parasailing o speed boat?',
			answer: 'Depende de si quieres mirar o manejar. En el parasailing vuelas colgado de un paracaídas sobre la costa de Bávaro, solo o en pareja, y despegas y aterrizas en la lancha. En la speed boat llevas tú el timón y te bajas a nadar en el arrecife.',
		},
		{
			question: '¿Hay que saber nadar para el Seaquarium?',
			answer: 'La caminata se hace con casco y un instructor. Hay que bajar por una escalera. Si no sabes nadar, confirma con el equipo las condiciones para participar en la caminata y el snorkel antes de reservar.',
		},
		{
			question: '¿Salen los buggies si llueve?',
			answer: 'Una lluvia ligera no suele impedir la ruta. El operador confirma si puede salir según el estado de los caminos. En el mar, el viento puede retrasar o suspender el vuelo.',
		},
		{
			question: '¿Qué excursión de aventura va mejor con niños pequeños?',
			answer: 'El safari, porque nadie maneja y los niños van sentados en el camión entre parada y parada. Lleva traje de baño y toalla para ellos, que hay parada en la playa.',
		},
	],
	faqTitle: 'Preguntas frecuentes sobre excursiones de aventura',
	cta: {
		title: '¿Qué día tienes libre?',
		text: 'Pásanos cuántos van y la edad de los niños, si los hay, y te proponemos la que mejor les encaja.',
		whatsappMessage: 'Hola, quiero hacer una excursión de aventura el [fecha] y no sé cuál elegir',
	},
	updatedAt: adventureContentDate,
};
