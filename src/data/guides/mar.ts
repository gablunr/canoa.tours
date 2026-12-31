import { formatPrice } from '../../lib/format';
import { saonaPortDeadline, vipPassengers } from '../tours/saona';
import { tourDetails, tourDetailsHref, type TourDetails } from '../tours/tours';
import { type Article, p, list, table } from './article';

const product = (key: string) => tourDetails.find(tour => tour.productKey === key);
const vip = product('isla-saona/vip-4-playas');
const first = product('isla-saona/first-class');
const catamaran = product('isla-saona/catamaran');
const privateBoat = product('isla-saona/privada');
const snorkel = product('isla-catalina/snorkel');
const dive = product('isla-catalina/buceo');
const link = (label: string, tour?: TourDetails) => tour ? `[${label}](${tourDetailsHref(tour)})` : label;

export const mar: Article[] = [
	{
		slug: 'saona-vip-o-first-class',
		silo: 'isla-saona',
		intent: 'comparar',
		title: 'Saona VIP 4 Playas o First Class, ¿cuál elegir?',
		description: 'Compara las paradas, los trayectos en barco, el almuerzo y el precio para dos adultos en Saona VIP 4 Playas y First Class desde Bayahíbe.',
		answer: 'Elige VIP 4 Playas si quieres bañarte en varias calas y hacer los dos trayectos en lancha rápida. Si te apetece navegar en catamarán, tener una tumbona en la playa y que te sirvan el almuerzo en la mesa, elige First Class. En ambas vuelves en lancha a Bayahíbe.',
		sections: [
			{
				title: 'Qué incluye cada salida desde Bayahíbe',
				blocks: [
					table(['Durante el día', 'VIP 4 Playas', 'First Class'], [
						['Ida a Saona', `Lancha rápida de hasta ${vipPassengers} pasajeros`, 'Zona reservada en el catamarán'],
						['En la playa', 'Dos calas de camino y una tercera playa para almorzar', 'Tumbona incluida'],
						['Almuerzo', 'Comida dominicana en la playa', 'Servicio en mesa'],
						['Regreso', 'Lancha rápida', 'Lancha rápida'],
						...(vip && first ? [['Por adulto sin traslado', formatPrice(vip.price), formatPrice(first.price)]] : []),
					]),
					p(`Si te atrae la idea de navegar en catamarán en ambos sentidos, ten en cuenta la vuelta al comparar. Incluso en ${link('Saona First Class', first)} la zona reservada corresponde al trayecto de ida.`),
				],
			},
			{
				title: 'Cómo se reparten las cuatro paradas de VIP',
				blocks: [
					p(`En ${link('Saona VIP 4 Playas', vip)} haces **tres paradas en playas y una en la piscina natural**. Las dos primeras son para bañarte en calas de camino a Saona. En la tercera puedes dejar la toalla, ir al agua y sentarte a comer. La última es un banco de arena en el mar.`),
					p('Sumas más de seis horas de playa a lo largo del día. Si piensas llevar un libro y pasar la tarde leyendo bajo una palmera, recuerda que ese tiempo se reparte entre varias paradas. Si te gusta explorar una costa distinta cada vez que bajas de la lancha, ahí está la ventaja de VIP.'),
				],
			},
			{
				title: 'La primera cala con niños',
				blocks: [
					p('Imagina que acabas de bajar de la lancha. Un niño quiere entrar en el agua enseguida y el otro necesita un rato para animarse. Cuando por fin se mete, toca recoger. Si eso te suena de tus vacaciones anteriores, quizás disfruten más con una tumbona como punto de encuentro y la posibilidad de ir y venir del agua a su ritmo en First Class.'),
					p('Ahora piensa en el niño que a los diez minutos ya ha recorrido la orilla y quiere saber qué hay detrás de la punta de la playa. En VIP, puedes proponerle que elija su cala favorita al final del día. Pídele que se fije en una cosa distinta en cada parada, como la forma de la costa o el color del agua junto a la arena.'),
				],
			},
			{
				title: 'Qué elegir si viajan dos personas',
				blocks: [
					...(vip && first ? [p(`Para dos adultos que llegan al puerto por su cuenta, VIP cuesta **${formatPrice(vip.price * 2)}** y First Class, **${formatPrice(first.price * 2)}**. Si salen del hotel, seleccionen la misma zona de recogida en ambas fichas para comparar el total.`)] : []),
					p('Imaginen el momento después del almuerzo. Si uno quiere bañarse otra vez y el otro prefiere descansar en una tumbona, First Class les resuelve los dos planes. Si ambos quieren aprovechar cada parada para nadar, lleven una bolsa pequeña que puedan recoger rápido al cambiar de playa.'),
				],
			},
			{
				title: '¿Y si lo que más te ilusiona es el catamarán?',
				blocks: [
					p(`Hay una tercera opción que conviene mirar antes de pagar. La excursión ${link('Saona en catamarán', catamaran)} comparte los trayectos de First Class, con ida en catamarán y regreso en lancha. A la hora de comer eliges del buffet en la playa. En First Class, en cambio, te sirven en la mesa.`),
					...(catamaran && first && first.price > catamaran.price ? [p(`Para una pareja que sale del puerto, pasar del catamarán a First Class cuesta **${formatPrice(2 * (first.price - catamaran.price))} más entre los dos**. Piensa en qué parte de la jornada aprovecharías ese gasto. Si sueles dejar la toalla en la arena y pasar casi todo el rato en el mar, quizá te baste con el catamarán. Si disfrutas de una sobremesa larga y una siesta en la tumbona, ya sabes cuánto reservar para darte ese gusto.`)] : []),
				],
			},
		],
		faqs: [
			{ question: '¿El catamarán de First Class es privado?', answer: 'Compartes el catamarán con otros viajeros. La reserva te da acceso a una zona del barco.' },
			{ question: '¿Puedo elegir las calas en VIP?', answer: 'La lancha compartida sigue un recorrido en grupo. Si quieres decidir las paradas, consulta la opción de lancha privada.' },
		],
	},
	{
		slug: 'como-ir-a-isla-saona-desde-bayahibe',
		silo: 'isla-saona',
		intent: 'planificar',
		title: 'Cómo ir a Isla Saona desde Bayahíbe por tu cuenta',
		description: 'Organiza tu llegada al puerto de Bayahíbe sin traslado. Consulta la hora de encuentro, cómo localizar al guía y qué prever para el regreso de Saona.',
		answer: `Reserva la excursión a Saona sin traslado y llega por tu cuenta al puerto de Bayahíbe. Para las salidas compartidas de Canoa debes estar con el guía a más tardar a las ${saonaPortDeadline} de la mañana. Desde allí sigues en barco con el grupo. Si reservas una lancha privada, acuerda la hora al reservar.`,
		sections: [
			{
				title: 'Qué reservar si ya estás en Bayahíbe',
				blocks: [
					p('Si te alojas en el pueblo, comprueba a qué distancia estás del punto de encuentro antes de decidir si vas a pie. Si duermes en Dominicus, pide a tu alojamiento que te calcule el trayecto hasta ese punto a primera hora y consulta el precio de un taxi de ida y vuelta.'),
					table(['Salida sin traslado', 'Barco de ida', 'Hora límite'], [
						[link('Saona en catamarán', catamaran), 'Catamarán', saonaPortDeadline],
						[link('VIP 4 Playas', vip), 'Lancha rápida', saonaPortDeadline],
						[link('First Class', first), 'Catamarán', saonaPortDeadline],
						[link('Lancha privada', privateBoat), 'Lancha para tu grupo', 'A convenir'],
					]),
					...(catamaran ? [p(`Por ejemplo, dos adultos en catamarán pagan **${formatPrice(2 * catamaran.price)}** desde el puerto. Suma el taxi de ambos trayectos al total de la pareja para saber cuánto les cuesta el día completo.`)] : []),
				],
			},
			{
				title: 'Cuándo compensa contratar un taxi',
				blocks: [
					p('Antes de decidir, comprueba si Canoa ofrece recogida en tu alojamiento. Consulta el precio para todo el grupo en la misma fecha, primero con salida desde el puerto y luego con la zona de tu hotel. La diferencia entre los dos totales es lo que puedes gastar en transporte por tu cuenta para que el día te salga por el mismo precio.'),
					p('Supón que viajan cuatro amigos y el taxista da un precio por coche. Pregúntale si caben los cuatro, si esa tarifa cubre la vuelta y si cobra algo por esperar. Si solo te ha cotizado la ida, pide también el importe del regreso. Ahora sí puedes dividir el viaje completo entre cuatro y decirle a cada uno cuánto le toca.'),
				],
			},
			{
				title: 'Cómo encontrar al guía en el puerto',
				blocks: [
					p('La noche anterior, [pide la ubicación exacta del encuentro]({{contactHref}}). Incluye el nombre de la excursión, la fecha y tu número de reserva. Guarda el mapa y el boleto en el móvil para poder consultarlos sin conexión.'),
					list(
						'Si vas en coche, pregunta dónde aparcar y cuánto se tarda a pie desde allí hasta el guía.',
						'Si vas en taxi, comparte la ubicación con el conductor antes de salir y acuerda dónde podrá recogerte a la vuelta.',
						'Si vas caminando, comprueba la ruta desde la salida de tu alojamiento y pregunta cómo reconocer al guía al llegar.',
					),
					p(`Las **${saonaPortDeadline}** son la hora límite para reunirte con el grupo. El barco zarpa después. Al calcular cuándo salir, incluye los minutos para aparcar, caminar y localizar al guía.`),
				],
			},
			{
				title: 'Un ejemplo para calcular la hora de salida',
				blocks: [
					p(`Imagina que quieres estar con el guía quince minutos antes de las ${saonaPortDeadline}. Tu alojamiento calcula veinte minutos de coche y tú dejas otros diez para aparcar y caminar. Así quedaría tu mañana con esas estimaciones.`),
					list(
						'A las 6:45 sal del alojamiento con el equipaje de playa listo y el mapa abierto.',
						'A las 7:05 llega a la zona de aparcamiento que te indicaron.',
						'A las 7:15 busca al guía en el punto acordado y ten a mano el boleto.',
					),
					p('Cambia los veinte minutos del ejemplo por el tiempo desde tu dirección. Si el desayuno del hotel empieza después de tu salida, pregunta la víspera si pueden prepararte algo para llevar. Es fácil olvidarse de ese detalle al poner la alarma.'),
				],
			},
			{
				title: 'Deja acordada la vuelta antes de embarcar',
				blocks: [
					p('Confirma con el guía dónde desembarcas y a qué hora prevé volver a Bayahíbe. Si has contratado un taxi, guarda el número del conductor y acuerda cuándo avisarle para que se acerque al puerto.'),
				],
			},
		],
		faqs: [
			{ question: '¿Puedo llegar por mi cuenta si ya pedí recogida?', answer: 'Contacta con Canoa antes de cambiar de plan. Confirma el cambio de punto de encuentro y cómo queda el importe de tu reserva.' },
			{ question: '¿Qué hago si voy a llegar tarde?', answer: 'Avisa a Canoa en cuanto lo sepas. Indica tu número de reserva y la hora prevista de llegada. La salida compartida sigue el horario del grupo.' },
		],
	},
	{
		slug: 'la-pared-o-el-acuario-snorkel-isla-catalina',
		silo: 'isla-catalina',
		intent: 'comparar',
		title: '¿La Pared o El Acuario para hacer snorkel en Isla Catalina?',
		description: 'Descubre qué se ve desde la superficie en El Acuario, dónde está la caída de coral de La Pared y qué parada incluye el snorkel de Canoa en Catalina.',
		answer: 'En la excursión de snorkel de Canoa haces una parada de alrededor de una hora y media en El Acuario. Allí puedes observar el arrecife desde la superficie. La Pared, también llamada El Muro, forma parte del recorrido de buceo con botella, que incluye una segunda inmersión en El Acuario.',
		sections: [
			{
				title: 'Qué cambia al mirar el arrecife desde arriba',
				blocks: [
					p('En **El Acuario** el fondo queda a unos 3 a 6 metros de la superficie. Con agua clara puedes ver cómo los peces entran y salen de los huecos del coral mientras flotas con la máscara puesta.'),
					p('En **La Pared** el arrecife cae en vertical. Piensa en la diferencia entre mirar el borde de un acantilado desde arriba y verlo de frente. Para apreciar el relieve de esa cara de coral, los buceadores descienden junto a ella con el instructor.'),
					table(['En la salida de Canoa', 'El Acuario', 'La Pared'], [
						['Con máscara y tubo', 'Parada de snorkel desde el barco', 'Fuera del recorrido de snorkel'],
						['Con botella', 'Inmersión sobre el arrecife', 'Inmersión junto a la caída de coral'],
						['Qué observar', 'Peces entre los corales', 'Relieve vertical del arrecife'],
					]),
				],
			},
			{
				title: 'Cómo leer el itinerario antes de reservar',
				blocks: [
					p('Al mirar fotos de Catalina encuentras una tomada desde arriba, con peces sobre un fondo de arena, y otra de un buceador frente a una pared de coral que se pierde en el azul. Las dos pueden ser del mismo día de excursión. La pista para saber cuál se parece a lo que vas a ver está en el punto de vista de la cámara.'),
					p('Busca en el programa el nombre de la parada junto a la actividad que has elegido. Si aparece «El Muro» en la descripción del buceo, ya has localizado La Pared. Si lo que quieres es ver esa caída de frente y nunca has usado botella, pregunta por el bautismo de buceo con instructor antes de comprar una plaza de snorkel.'),
				],
			},
			{
				title: 'Cómo aprovechar la parada en El Acuario',
				blocks: [
					p('Entras al agua desde el barco y no haces pie. Si es tu primera vez, cuéntaselo al guía antes de salir y consulta qué nivel de natación requiere la actividad. El equipo incluye máscara, tubo y chaleco.'),
					list(
						'Antes de entrar, pide al guía que revise el ajuste de la máscara y te señale la zona de snorkel.',
						'Una vez en el agua, elige un grupo de corales y observa sus bordes. Prueba a quedarte quieto un momento para distinguir los peces más pequeños.',
						'Si llevas cámara, haz primero una toma amplia. Así podrás reconocer después por dónde se movían los peces sin tener que perseguirlos.',
					),
				],
			},
			{
				title: 'Qué grabar en El Acuario con una cámara acuática',
				blocks: [
					p('En una pantalla pequeña cuesta distinguir un pez del fondo mientras se mueve. Prueba a encuadrar el límite entre una zona de arena clara y el coral. Si un pez sale de su escondite y cruza la arena, su silueta se verá mucho mejor. Sigue grabando unos segundos más después de que salga del plano. A veces lo interesante es ver quién viene detrás.'),
					p('Si van dos personas y llevan una sola cámara, pueden planear dos recuerdos distintos. Una toma desde arriba conserva el dibujo del arrecife. Otra, con la cámara casi horizontal y tu acompañante en el encuadre, muestra cómo se veía el mar desde la máscara. Acuerden antes quién lleva la cámara y quién aparecerá en el vídeo.'),
				],
			},
			{
				title: 'Si tu acompañante quiere ver La Pared',
				blocks: [
					p(`Pueden salir juntos en barco desde el río Cumayasa si hay plazas para ambas actividades el mismo día. Uno reserva ${link('snorkel en El Acuario', snorkel)} y el otro, ${link('buceo en los dos arrecifes', dive)}. En el agua cada grupo sigue su recorrido.`),
					...(snorkel ? [p(`El snorkel cuesta **${formatPrice(snorkel.price)} por adulto sin traslado**. Después del arrecife tienes tiempo de playa y almuerzo buffet en Catalina.`)] : []),
				],
			},
		],
		faqs: [
			{ question: '¿La Pared y El Muro son dos paradas distintas?', answer: 'Son dos nombres del mismo punto de buceo en Isla Catalina. La otra inmersión se hace en El Acuario.' },
			{ question: '¿Se ven siempre los mismos peces en El Acuario?', answer: 'La visibilidad y los peces que pasan por el arrecife varían. Pregunta al guía qué ha visto ese día y dónde mirar.' },
		],
	},
];
