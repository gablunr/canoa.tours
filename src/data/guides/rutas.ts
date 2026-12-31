import { formatPrice } from '../../lib/format';
import { scheduleWhen, tourDetails, tourDetailsHref, type TourDetails } from '../tours/tours';
import { type Article, p, list, table } from './article';

const findTour = (key: string) => tourDetails.find(tour => tour.productKey === key);
const link = (tour: TourDetails | undefined, title: string) => tour ? `[${title}](${tourDetailsHref(tour)})` : title;
const fare = (tour?: TourDetails, count = 1) => tour ? formatPrice(count * tour.price) : 'Consultar';
const maravillas = findTour('samana/3-maravillas');
const season = maravillas?.seasonal;
const limon = findTour('samana/cayo-levantado-el-limon');
const classic = findTour('santo-domingo/clasica');
const vip = findTour('santo-domingo/vip');
const safari = findTour('aventura/safari');
const buggy = findTour('aventura/buggies');
const predator = findTour('aventura/buggies-predator');

export const rutas: Article[] = [
	{
		slug: 'temporada-de-ballenas-en-samana',
		silo: 'samana',
		intent: 'planificar',
		title: 'Temporada de ballenas en Samaná desde Punta Cana',
		description: 'Cuándo viajar para ver ballenas jorobadas en Samaná, qué cambia en 3 Maravillas y cómo elegir la fecha de salida desde Punta Cana.',
		answer: 'Las ballenas jorobadas llegan a Samaná entre enero y marzo. Si puedes elegir el mes, febrero queda en mitad de la temporada. Desde Punta Cana, la excursión 3 Maravillas dedica el tiempo de Playa Esmeralda a buscar ballenas en la bahía. El avistamiento depende de los animales.',
		sections: [
			{
				title: 'Qué fechas cubre la excursión',
				blocks: [
					p('Durante el invierno del Atlántico norte, las jorobadas llegan a las aguas del [Santuario de Mamíferos Marinos](https://es.godominicanrepublic.com/que-hacer/santuario-de-mamiferos-marinos) para aparearse y dar a luz. La temporada en la bahía puede durar más que las salidas organizadas desde tu hotel.'),
					p(season
						? `**${season.label}**, ${link(maravillas, 'Samaná 3 Maravillas')} incluye la búsqueda de ballenas. La excursión completa cuesta ${formatPrice(season.adultPrice)} por adulto${season.childPrice === null ? '' : ` y ${formatPrice(season.childPrice)} por niño`}. Si tu estancia coincide con el cambio de temporada, cuenta la fecha de la excursión, aunque hayas reservado meses antes.`
						: `Consulta las próximas fechas y la tarifa de temporada de ${link(maravillas, 'Samaná 3 Maravillas')} antes de elegir la semana del viaje. Si llegas en enero o marzo, comprueba qué recorrido corresponde a tu día de salida.`),
				],
			},
			{
				title: 'Una semana de vacaciones entre dos temporadas',
				blocks: [
					p('Imagina que llegas a Punta Cana tres días antes de que empiecen las salidas para ver ballenas y te quedas siete noches. En el calendario del hotel tienes una semana entera. Para ir a Samaná con ese recorrido te quedan apenas cuatro días completos, una vez que descuentas el del vuelo de vuelta.'),
					p(maravillas ? `3 Maravillas sale **${scheduleWhen(maravillas.days)}**. Mira cuáles de esos cuatro días coinciden con las salidas y comprueba las plazas para todo tu grupo. Si solo te encaja una fecha, reserva primero Samaná y deja para después los planes que puedas mover.` : 'Mira cuáles de esos cuatro días coinciden con las salidas de 3 Maravillas. Si solo te encaja una fecha, reserva primero Samaná y deja para después los planes que puedas mover.'),
					p('¿Viajas justo al final de la temporada? Haz la cuenta al revés. Si tu última oportunidad cae al día siguiente de aterrizar, consulta la hora de recogida antes de contar con esa mañana.'),
				],
			},
			{
				title: 'Qué pasa con el tiempo de playa',
				blocks: [
					table(['Parada', 'Con búsqueda de ballenas', 'Fuera de temporada'], [
						['Bahía de Samaná', 'Travesía y búsqueda', 'Travesía'],
						['Cayo Levantado', 'Unos 90 minutos de playa', 'Unos 90 minutos de playa'],
						['Playa Esmeralda', 'Se omite', 'Alrededor de una hora'],
						['Montaña Redonda', 'Mirador y columpios', 'Mirador y columpios'],
					]),
					p(`Si dudas entre la cascada y las ballenas, fíjate en el recorrido del barco. En ${link(limon, 'Cayo Levantado y El Limón')} cruzas la bahía para llegar a Santa Bárbara de Samaná. Incluso en febrero, el barco sigue rumbo al muelle sin dedicar una parte del trayecto a buscar jorobadas.`),
				],
			},
			{
				title: 'Cómo reconocer a una jorobada desde el barco',
				blocks: [
					p('Es fácil pasar la travesía esperando un salto y perderse lo que ocurre a ras del agua. Busca una pequeña nube de vapor que se disipa enseguida. Es el soplo de la ballena al respirar. Mantén la vista en esa zona para intentar distinguir el lomo cuando asome entre las olas.'),
					p('Si llega a levantar la cola antes de sumergirse, fíjate en el borde y en las manchas claras y oscuras de la parte inferior. La [ficha de la jorobada de NOAA](https://www.fisheries.noaa.gov/species/humpback-whale) explica cómo esas marcas permiten distinguir a un ejemplar de otro.'),
					p('¿Van dos y les gusta hacer fotos? Prueben a turnarse. Mientras uno sigue el movimiento con la cámara, el otro puede mirar un tramo más amplio de la bahía y avisar si aparece otro soplo.'),
				],
			},
			{
				title: 'Cómo organizar la salida desde Punta Cana',
				blocks: [
					list(
						'Elige una fecha al principio de tus vacaciones y deja libre otro día de salida por si el estado del mar obliga a cambiar de día.',
						'Lleva el bañador puesto y guarda una muda seca para la subida a Montaña Redonda. Así aprovechas el rato de playa en Cayo Levantado.',
						'Si quieres hacer fotos, deja el móvil a mano durante la travesía. Mira primero hacia donde indique el guía y luego busca el encuadre en la pantalla.',
					),
				],
			},
		],
		faqs: [
			{ question: '¿Hay algún día con avistamiento garantizado?', answer: 'Ninguno. Incluso en plena temporada, las ballenas se desplazan libremente. Puedes elegir una salida que dedique tiempo a buscarlas, pero su aparición es imprevisible.' },
			{ question: '¿Puedo elegir Playa Esmeralda si prefiero quedarme en tierra?', answer: 'El grupo sigue un mismo itinerario. Si quieres conocer las dos playas en un día, busca una fecha de 3 Maravillas fuera de la temporada de ballenas.' },
		],
	},
	{
		slug: 'que-ver-en-los-tres-ojos-desde-punta-cana',
		silo: 'santo-domingo',
		intent: 'descubrir',
		title: 'Qué ver en Los Tres Ojos desde Punta Cana',
		description: 'Conoce los lagos de Los Tres Ojos, cómo se baja a la cueva y qué incluye cada excursión a Santo Domingo desde Punta Cana.',
		answer: 'En Los Tres Ojos bajas por escaleras a una cueva con tres lagos de agua dulce. Hay un cuarto lago al aire libre, Los Zaramagullones. Tanto la excursión Clásica como la VIP desde Punta Cana incluyen la entrada al parque antes del paseo por la Zona Colonial.',
		sections: [
			{
				title: 'Por qué se habla de cuatro lagos',
				blocks: [
					p('El nombre del parque viene de los tres lagos interiores. Mientras bajas, fíjate en la luz que entra entre las rocas. Desde un mismo tramo de escalera puedes ver el reflejo de las hojas sobre el agua y, unos pasos más abajo, el fondo del lago.'),
					table(['Lago', 'En qué fijarte'], [
						['Lago de Azufre', 'El color del agua junto a las paredes de roca'],
						['La Nevera', 'La sombra que cubre el agua bajo la bóveda'],
						['Lago de las Damas', 'El contorno de la orilla entre las rocas'],
						['Los Zaramagullones', 'El cielo abierto y la vegetación que rodea el lago'],
					]),
					p('La [Dirección General de Cine](https://dgcine.gob.do/locaciones/locacion/los-tres-ojos/) destaca la vegetación y los patos que habitan en Los Zaramagullones. Si te interesa especialmente el cuarto lago, pregunta al guía antes de bajar si el recorrido del día llega hasta allí.'),
				],
			},
			{
				title: 'Dos fotos del mismo lago con el móvil',
				blocks: [
					p('Prueba a hacer la primera foto desde arriba, donde todavía se vea parte de la bóveda. Incluye la silueta de la roca en la esquina superior y toca la zona iluminada del agua en la pantalla. Si el reflejo del cielo sale blanco, baja un poco la exposición hasta distinguir las hojas.'),
					p('Para la segunda, espera a que el recorrido te deje más cerca del nivel del agua. Elige un tramo de orilla donde se junten la piedra y su reflejo. Con ese encuadre más cerrado se aprecia mejor el dibujo de la roca. Apoya los codos contra el cuerpo y espera un instante después de pulsar el botón, sobre todo si el móvil activa el modo nocturno.'),
					p('Al salir, compara las dos imágenes. ¿En cuál se adivina mejor la profundidad de la cueva? ¿En cuál ves más detalles del fondo?'),
				],
			},
			{
				title: 'De la cueva a las calles de Santo Domingo',
				blocks: [
					p('Los Tres Ojos queda en Santo Domingo Este, al otro lado del río Ozama respecto a la Zona Colonial. Al volver al vehículo después de la visita, todavía tienes por delante unos dos kilómetros de paseo a pie por la ciudad.'),
					list(
						'Elige calzado con buen agarre que también te resulte cómodo sobre adoquines.',
						'Guarda la botella de agua en una mochila pequeña para tener las manos libres en las escaleras.',
						'Si quieres una foto de la cueva, espera a llegar a un descansillo y deja paso a quienes suben.',
					),
				],
			},
			{
				title: 'Qué hacer si alguien prefiere quedarse arriba',
				blocks: [
					p('Imagina que viajas con tu padre. Le apetece recorrer las plazas de Santo Domingo, pero le cuesta subir escaleras. Antes de reservar, pregunta dónde podría esperar mientras el resto baja a los lagos y cómo se llega desde ese punto hasta el vehículo. Menciona si necesita sentarse durante la espera para que el equipo pueda comprobar qué opciones hay.'),
					p('Si les confirman que pueden dividir el grupo, acuerden con el guía un lugar concreto para reunirse. Hagan una foto del punto de encuentro y apunten la hora antes de separarse. Así evitan depender de la cobertura del móvil dentro de la cueva.'),
					p('Ya en la Zona Colonial, pueden aprovechar el tiempo libre para tomar algo cerca del parque Colón. Desde allí se ve la Catedral Primada y pueden decidir sobre la marcha cuánto quieren caminar por la calle El Conde.'),
				],
			},
			{
				title: 'Qué cambia al elegir la excursión VIP',
				blocks: [
					p(`Si el motivo de tu viaje son los lagos, la ${link(classic, 'excursión Clásica')} ya incluye la entrada y el almuerzo buffet${classic ? ` desde ${fare(classic)} por persona` : ''}. En la ciudad ves la Catedral Primada y el Alcázar de Colón por fuera.`),
					p(`En la ${link(vip, 'excursión VIP')}${vip ? `, desde ${fare(vip)} por persona,` : ''} viajas en un minibús de hasta 15 personas y visitas el interior de ambos edificios con guía.`),
				],
			},
		],
		faqs: [
			{ question: '¿Cuánto se tarda en llegar desde Punta Cana?', answer: 'Calcula unas dos horas y media por carretera hasta Santo Domingo. La duración del traslado varía según las recogidas y el tráfico. Reserva el día entero para la excursión.' },
			{ question: '¿Puedo bajar con un cochecito de bebé?', answer: 'La bajada a los lagos tiene escaleras. Consulta antes de reservar si puedes dejar el cochecito en el vehículo y recuperarlo para el paseo por la ciudad.' },
		],
	},
	{
		slug: 'safari-dominicano-o-buggies',
		silo: 'aventura',
		intent: 'comparar',
		title: 'Safari dominicano o buggies en Punta Cana',
		description: 'Compara el safari por Higüey y Anamuya con los buggies de Macao por duración, paradas y precio total para dos adultos.',
		answer: 'Elige el safari si quieres pasar el día recorriendo el campo en camión, probar café y cacao en una plantación y almorzar en ruta. Si prefieres conducir por caminos de tierra y dedicar solo medio día a la excursión, elige los buggies. Las dos rutas paran en playa Macao.',
		sections: [
			{
				title: 'Cómo es el recorrido de cada excursión',
				blocks: [
					p(`En el ${link(safari, 'safari dominicano')} viajas de pasajero por Higüey y Anamuya. En la plantación, aprovecha la degustación para preguntar cómo se prepara el café que acabas de probar. Si te apetece llevarte un paquete a casa, lleva algo de efectivo.`),
					p(`En la ${link(buggy, 'ruta en buggy 4×4')} compartes un vehículo de dos plazas. Entre los tramos de tierra hay paradas en un rancho y en una cueva. Lleva el bañador puesto para darte un baño y guarda la ropa limpia en una bolsa cerrada.`),
				],
			},
			{
				title: 'Qué preguntar en la plantación de Anamuya',
				blocks: [
					p('Si en casa preparas café todas las mañanas, empieza la conversación por tu cafetera. Cuéntale a quien sirve la degustación si usas una italiana o una de filtro y pregunta cómo muele el café para prepararlo allí. Si te gusta la taza, apunta también cuánta agua usa. Son dos detalles que se olvidan en cuanto vuelves al hotel.'),
					p('Con el cacao, prueba a averiguar qué lleva exactamente lo que acabas de saborear. Si quieres preparar chocolate caliente en casa, pregunta si el producto que te interesa ya lleva azúcar, cuánto se usa por taza y cómo se disuelve. Haz una foto de la etiqueta para recordar cuál probaste.'),
					p('Si te quedarías un buen rato haciendo esas preguntas, reserva el día para el safari. En la ruta de Macao el atractivo para quien conduce está en los caminos entre paradas.'),
				],
			},
			{
				title: 'Cuánto cuesta la salida para dos adultos',
				blocks: [
					table(['Para dos', 'Safari dominicano', 'Buggy 4×4'], [
						['Tiempo', 'Unas ocho horas', 'Medio día'],
						['Qué reservas', 'Dos plazas en el camión', 'Un vehículo doble'],
						['Tarifa base', `${fare(safari)} por adulto`, `${fare(buggy)} por vehículo`],
						['Total para dos', fare(safari, 2), fare(buggy)],
					]),
					p('El precio del buggy doble ya cubre al conductor y al acompañante. Si los dos quieren conducir, consulten antes si pueden cambiar de asiento durante la ruta y qué requisitos debe cumplir cada conductor.'),
					p('Selecciona tu hotel al comparar los precios para saber si hay suplemento por recogida. Si eliges el buggy de la mañana y quieres almorzar en el hotel, comprueba también la hora prevista de regreso.'),
				],
			},
			{
				title: 'Cuatro amigos y dos conductores',
				blocks: [
					p('Supón que son cuatro adultos y dos tienen ganas de conducir. Con dos buggies dobles pueden formar las parejas antes de salir del hotel. Si uno de los conductores cambia de idea, consulten qué alternativas hay antes de pagar. Un vehículo familiar de cuatro plazas podría encajar mejor y se pide por consulta.'),
					p(buggy && safari ? `Para los cuatro, dos buggies 4×4 suman **${fare(buggy, 2)}** y cuatro plazas de safari suman **${fare(safari, 4)}**, antes de posibles suplementos de recogida. Al repartir los gastos, tengan en cuenta dónde van a comer. El safari incluye el almuerzo y, con el buggy, pueden organizar la comida según el turno que elijan.` : 'Al repartir los gastos, tengan en cuenta dónde van a comer. El safari incluye el almuerzo y, con el buggy, pueden organizar la comida según el turno que elijan.'),
					p(buggy && predator ? `Si les atrae el motor más potente del ${link(predator, 'Predator')}, repitan la cuenta para dos vehículos. El total pasa a ${fare(predator, 2)}. Ambas opciones incluyen la playa de Macao y la parada en el rancho.` : 'Si les interesa otro modelo, pidan el precio de los dos vehículos juntos y comprueben cuántas plazas incluye cada uno.'),
				],
			},
			{
				title: 'Cómo elegir si viajas en grupo',
				blocks: [
					list(
						'**Tres amigos.** Para el safari basta con contar las plazas. Para los buggies, pide precio para la tercera persona antes de dividir el total entre tres.',
						'**Dos adultos y dos niños.** Pregunta por el buggy familiar de cuatro plazas y confirma las edades admitidas. Compara ese importe con la tarifa del safari para cada niño.',
						'**Un grupo que prefiere ir de pasajero.** En el safari viajan juntos en el camión y nadie del grupo tiene que ponerse al volante.',
					),
				],
			},
		],
		faqs: [
			{ question: '¿El safari es para ver animales?', answer: 'El recorrido se centra en el campo dominicano, los cultivos de café y cacao y la playa de Macao. La palabra safari hace referencia al recorrido en camión.' },
			{ question: '¿También se mancha quien va de acompañante en el buggy?', answer: 'Sí. El polvo y las salpicaduras llegan a los dos asientos. Llevad calzado cerrado, gafas, un pañuelo para el polvo y una muda para la vuelta.' },
		],
	},
];
