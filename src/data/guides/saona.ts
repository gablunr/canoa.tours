import { formatPrice } from '../../lib/format';
import { inlineMarkdown } from '../../lib/guides/inline-markdown';
import { saonaPortDeadline, vipPassengers } from '../tours/saona';
import { pickupSummary, tourDetails, tourDetailsHref, type TourDetails } from '../tours/tours';
import type { GuideContent } from './guide-content';

const paragraph = (text: string) => ({ type: 'paragraph' as const, html: inlineMarkdown(text) });
const product = (slug: string) => tourDetails.find(tour => tour.productKey === 'isla-saona/' + slug);
const link = (title: string, tour: TourDetails) => inlineMarkdown(`[${title}](${tourDetailsHref(tour)})`);

export function reviseSaona(content: GuideContent, reef?: string): GuideContent {
	const vip = product('vip-4-playas');
	const first = product('first-class');
	const catamaran = product('catamaran');
	const privateBoat = product('privada');
	if (!vip || !first || !catamaran || !privateBoat) return content;

	const pickup = vip.pickupFees.bavaro;
	const total = 2 * (vip.price + (pickup ?? 0));
	const deposit = 2 * vip.deposit;

	return {
		answer: 'En Saona vas a subir y bajar del barco varias veces. Lleva una mochila pequeña que te deje las manos libres. Sal del hotel con el bañador puesto, guarda el móvil en una funda impermeable y separa la ropa seca de la toalla para la vuelta.',
		sections: [
			{
				title: 'Lista de qué llevar a Isla Saona en la mochila',
				blocks: [
					{
						type: 'list',
						items: [
							'Bañador puesto y ropa ligera encima.',
							'Sandalias que se puedan mojar y se sujeten al pie.',
							'Una toalla por persona, mejor si se seca rápido.',
							'Protector solar biodegradable y resistente al agua.',
							'Gorra o sombrero con cordón y gafas de sol.',
							'Funda impermeable para el móvil y el dinero.',
							'Efectivo en billetes pequeños para los extras.',
							'Muda seca y una bolsa reutilizable para la ropa mojada.',
							'Boleto guardado en el teléfono para consultarlo sin conexión.',
						],
					},
					paragraph(`**Antes de salir**, mira dónde empieza tu excursión. Si vas por tu cuenta a una salida compartida, llega al [puerto de Bayahíbe](/isla-saona#embarque) a más tardar a las **${saonaPortDeadline} de la mañana**. Si has contratado el traslado, sigue la hora de recogida que figura en tu boleto. En la privada, confirma la hora acordada con el equipo.`),
				],
			},
			{
				title: 'Qué ropa llevar en el barco y en la playa',
				blocks: [
					paragraph('Una camiseta y un pantalón corto o un vestido de playa son fáciles de quitar al llegar a la primera parada. Al desembarcar puedes tener que dar unos pasos por el agua. Si vas con zapatillas de tela, acabarás cargando con ellas mojadas todo el día.'),
					paragraph('La toalla va arriba de la mochila. La muda, al fondo y dentro de una bolsa seca. Así puedes sacar la toalla después de cada baño sin mojar la camiseta que te pondrás para volver al hotel.'),
					paragraph('En la lancha, el viento se lleva las gorras sueltas. Si la tuya no tiene cordón, guárdala antes de arrancar. Haz lo mismo con las gafas de sol cuando vayas a entrar en el agua.'),
				],
			},
			{
				title: 'Protección solar para un día entero al sol',
				blocks: [
					paragraph('En la playa puedes buscar sombra bajo las palmeras. En la piscina natural estarás en un banco de arena en medio del mar. Guarda el **protector solar biodegradable** en un bolsillo al que llegues sin vaciar la mochila y sigue las indicaciones del envase después de bañarte.'),
					paragraph('Una camiseta de baño de manga larga te cubre los hombros en el agua y en el barco. Si viajas con niños, deja la suya junto a la toalla para tenerla a mano en cada parada.'),
				],
			},
			{
				title: 'Cuánto efectivo llevar y para qué',
				blocks: [
					paragraph('Separa el dinero en dos partes. La primera es el **saldo de la reserva**. Comprueba en tu confirmación cuánto falta por pagar y cómo abonarlo. La segunda es lo que quieras gastar en fotos, recuerdos, bebidas especiales o propinas. Para esos extras lleva dólares o pesos dominicanos en billetes pequeños.'),
					...(pickup === undefined ? [] : [paragraph(`**Dos adultos en la VIP desde Bávaro.** La excursión cuesta ${formatPrice(vip.price)} por persona y el traslado suma ${formatPrice(pickup)} por persona. En total son **${formatPrice(total)}**. Si al reservar pagaste ${formatPrice(deposit)} de anticipo, quedan **${formatPrice(total - deposit)}** para el día de la excursión. Las compras en la playa van aparte.`)]),
					paragraph(`**¿Has reservado la lancha privada?** ${pickupSummary(privateBoat)} Comprueba el importe de tu hotel en el [comparador de Isla Saona](/isla-saona#comparar). Si ya tienes la reserva, evita sumar el transporte dos veces.`),
				],
			},
			{
				title: 'Qué cambia según la excursión que elijas',
				blocks: [
					{
						type: 'table',
						head: ['Excursión', 'Cómo es el día', 'Qué te conviene llevar'],
						rows: [
							[link('VIP 4 Playas', vip), `Lancha de hasta ${vipPassengers} pasajeros. Tres playas y la piscina natural, con más de seis horas de playa en total.`, 'Una toalla de secado rápido y una bolsa que puedas cerrar entre paradas.'],
							[link('First Class', first), 'Zona reservada en el catamarán, tumbona y almuerzo en mesa. Vuelta en lancha.', 'Tu toalla. La tumbona ya está incluida.'],
							[link('Catamarán', catamaran), 'Ida en catamarán y vuelta en lancha. Unas tres horas y media entre la playa y la piscina natural.', 'Efectivo si quieres alquilar una tumbona o pedir bebidas premium en la playa.'],
							[link('Privada', privateBoat), 'Lancha para tu grupo. Acordáis las paradas con el capitán.', 'Si queréis hacer snorkel, confirmad el equipo antes de salir o llevad gafas y tubo.'],
						],
					},
					...(reef ? [paragraph(`¿Estás pensando en llevar aletas? En la piscina natural de Saona la parada es para bañarse. Si lo que buscas es ver peces entre corales, echa un vistazo a las opciones de [snorkel y buceo en Isla Catalina](${reef}).`)] : []),
				],
			},
			{
				title: 'Qué no llevar a Isla Saona',
				blocks: [
					paragraph('Saona forma parte del Parque Nacional Cotubanamá. Deja en el hotel las botellas, bolsas, vasos y cubiertos de plástico de un solo uso y los envases de unicel. Para llevar agua o algo de comer durante el traslado, usa una botella rellenable y un recipiente reutilizable.'),
					paragraph('Deja también las joyas y los objetos de valor que no vayas a usar. Antes de volver a subir al barco, revisa la arena alrededor de tu toalla y recoge tus residuos. Si ves estrellas de mar en la piscina natural, obsérvalas sin tocarlas ni sacarlas del agua.'),
				],
			},
		],
		faqs: [
			{ question: '¿Hay cajeros en Isla Saona o se puede pagar con tarjeta?', answer: 'No cuentes con encontrar un cajero ni con pagar con tarjeta en los puestos de la playa. Lleva el efectivo que quieras gastar desde el hotel. Los billetes pequeños ayudan si el vendedor no tiene cambio.' },
			{ question: '¿Hay que llevar comida y agua a Isla Saona?', answer: 'Las cuatro excursiones incluyen almuerzo y bebidas a bordo. Si sales del hotel antes del desayuno, puedes llevar algo para el camino a Bayahíbe en un recipiente reutilizable.' },
			{ question: '¿Qué llevar a Isla Saona con niños?', answer: 'Prepara una muda por niño, una camiseta para el agua, gorra y toalla. Una bolsa separada para cada muda te permite cambiar a un niño sin mojar la ropa de los demás.' },
			{ question: '¿Necesito gafas de snorkel para la piscina natural?', answer: 'No hacen falta para bañarte en el banco de arena. Si has acordado una parada de snorkel en la lancha privada, confirma con el equipo qué material tendrás a bordo.' },
			{ question: '¿Qué pasa si llueve el día de la excursión a Isla Saona?', answer: 'Guarda el teléfono y la muda en una bolsa impermeable. Si hay mal tiempo, consulta al equipo antes de cambiar de planes. La decisión de salir al mar depende de las condiciones de navegación.' },
		],
		tour: { destinationId: 'isla-saona', tourSlug: vip.tour.slug, note: 'Las cuatro paradas incluyen la piscina natural. Si quieres pasar más de seis horas en la playa, consulta los días de salida y la recogida desde tu hotel.' },
	};
}
