import { quoteBooking } from '../../lib/booking/pricing';
import { formatPrice } from '../../lib/format';
import { scheduleWhen, tourDetails, tourDetailsHref, type TourDetails } from '../tours/tours';
import { type Article, p, list, table } from './article';

const excursion = (key: string) => tourDetails.find(candidate => candidate.productKey === key);

const coco = excursion('fiesta/coco-bongo');
const imagine = excursion('fiesta/imagine-cave');
const party = excursion('fiesta/party-boat');
const speed = excursion('aventura/speed-boat');
const vuelo = excursion('aventura/parasailing');
const safari = excursion('aventura/safari');
const saona = excursion('isla-saona/catamaran');

function desdeBavaro(tour: TourDetails) {
	return quoteBooking({
		pricingMode: tour.pricePer === 'group' ? 'per_group' : 'per_person',
		adultPrice: tour.price,
		childPrice: null,
		adults: 2,
		children: 0,
		infants: 0,
		depositType: 'fixed',
		depositValue: tour.deposit,
		pickupFeePerPerson: tour.pickupFees.bavaro ?? null,
		pickupPerGroup: tour.productKey === 'aventura/speed-boat',
		insurance: false,
		insurancePricePerPerson: 0,
		coupon: null,
	});
}

const lancha = speed && desdeBavaro(speed);
const isla = saona && desdeBavaro(saona);
const noche = coco && desdeBavaro(coco);

export const viajeros: Article[] = [];

if (coco && imagine && party && noche) {
	viajeros.push({
		slug: 'coco-bongo-vs-imagine-vs-party-boat',
		silo: 'fiesta',
		intent: 'comparar',
		title: 'Coco Bongo, Imagine o Party Boat en Punta Cana',
		description: 'Compara el espectáculo de Coco Bongo, la pista de Imagine Cave y la fiesta en barco por Bávaro según el horario, la edad y el precio con traslado.',
		answer: 'Elige Coco Bongo si te apetece ver acrobacias entre canción y canción, Imagine Cave si quieres pasar la noche bailando en una cueva y Party Boat si prefieres combinar música, snorkel y baño de día. De las tres salidas, solo el barco admite menores.',
		sections: [
			{
				title: 'Cómo se vive cada fiesta',
				blocks: [
					p(`En [Coco Bongo](${tourDetailsHref(coco)}) la atención pasa de la pista al escenario con cada número. Es una buena opción si a unos les encanta bailar y otros disfrutan más viendo el espectáculo. Con la entrada Open Bar todos lo ven de pie.`),
					p(`En [Imagine Cave](${tourDetailsHref(imagine)}) el atractivo está en bailar entre paredes de roca. Si tu grupo suele buscar una discoteca después de cenar y quiere seguir en la pista toda la noche, empezaría por aquí.`),
					p(`En el [Party Boat](${tourDetailsHref(party)}) llevas el bañador puesto. Sales de Playa Bávaro y durante unas tres horas alternas la música a bordo con una parada en el arrecife y un baño en la piscina natural.`),
				],
			},
			{
				title: 'Cuánto cuesta salir desde Bávaro',
				blocks: [
					p('La primera tarifa corresponde a un adulto. La última columna suma la recogida de dos adultos en un hotel de la zona de Bávaro. Comprueba el precio de tu fecha antes de reservar.'),
					table(['Fiesta', 'Por persona', 'Dos con traslado'], [
						['Coco Bongo', formatPrice(coco.price), formatPrice(noche.total)],
						['Imagine Cave', formatPrice(imagine.price), formatPrice(desdeBavaro(imagine).total)],
						['Party Boat', formatPrice(party.price), formatPrice(desdeBavaro(party).total)],
					]),
					p('Coco Bongo incluye el transporte desde Bávaro. En Imagine y en el barco se añade al elegir el hotel. Si vas por tu cuenta, calcula también cuánto te costará volver de madrugada desde la cueva.'),
				],
			},
			{
				title: 'Qué día encaja mejor',
				blocks: [
					p(`Canoa ofrece Coco Bongo ${scheduleWhen(coco.days)}, Imagine ${scheduleWhen(imagine.days)} y el barco ${scheduleWhen(party.days)}. Si mañana madrugas para ir a Saona, reserva la noche de discoteca para la víspera de un día libre.`),
				],
			},
			{
				title: 'Cómo ponerse de acuerdo entre seis amigos',
				blocks: [
					p('Imagina que viajan seis por un cumpleaños. Dos quieren hacerse la foto en la cueva, otros dos vienen hablando del espectáculo desde que compraron los vuelos y los últimos prefieren una tarde de playa. Antes de votar, pregúntense qué momento de la celebración quieren compartir los seis.'),
					p('Si la idea es que el cumpleañero vea su primer espectáculo de acrobacias, reserven juntos Coco Bongo y organicen el brindis durante la cena. En la pista, con los ojos en el escenario y la música alta, cuesta reunir al grupo para decir unas palabras.'),
					p('Si lo que más ilusión les hace es bañarse juntos en el mar, elijan el barco. Quien prefiera saltarse el snorkel puede quedarse a bordo escuchando música y reunirse con los demás en la parada de la piscina natural. Para ver los corales les prestan gafas y tubo.'),
				],
			},
			{
				title: 'Qué mirar en el cartel de Imagine antes de elegir noche',
				blocks: [
					p('A veces la decisión empieza con un vídeo de una pista entre paredes de roca. Guárdalo y pregunta a qué sala corresponde. En Imagine cambian la música y las salas abiertas según el evento. Si van por un estilo musical en particular, comprueben la programación de esa fecha antes de mover una cena o cambiar otra excursión.'),
					p('Al entrar, averigüen qué zonas pueden visitar con el boleto. Elijan un punto que todos reconozcan para volver a encontrarse si se separan. Si contrataron el traslado, aprovechen ese momento para ubicar la salida por la que se llega al vehículo. Al final de la noche es fácil que cada uno recuerde una puerta distinta.'),
				],
			},
		],
		faqs: [
			{ question: '¿Podemos ir con un amigo de 17 años?', answer: 'Sí, al barco de día. Coco Bongo e Imagine exigen 18 años. Lleven un documento oficial vigente con foto para la entrada.' },
			{ question: '¿Qué opción elegir si quiero cenar en el hotel después?', answer: 'El barco de día deja la noche libre. Confirma la hora de regreso a tu hotel antes de reservar mesa.' },
		],
	});
}

if (speed && vuelo && lancha) {
	viajeros.push({
		slug: 'speed-boat-vs-parasailing',
		silo: 'aventura',
		intent: 'comparar',
		title: 'Speed Boat o parasailing en Bávaro, ¿cuál elegir?',
		description: 'Compara los minutos de conducción y de vuelo, las paradas para nadar y el precio para dos con recogida en Bávaro.',
		answer: 'En Speed Boat conduces una lancha doble unos 40 minutos y paras para hacer snorkel. En parasailing pasas entre 8 y 10 minutos en el aire y ves la costa desde arriba. Si quieres compartir el vuelo con tu pareja, la tripulación debe confirmar que pueden subir juntos.',
		sections: [
			{
				title: 'Cuánto tiempo pasas al timón o en el aire',
				blocks: [
					p('Si tienes una mañana libre, distingue la duración de la salida de los minutos que dura la actividad principal. Pregunta también a qué hora pasa el transporte por tu hotel y cuándo te deja de vuelta.'),
					table(['En Bávaro', 'Speed Boat', 'Parasailing'], [
						['Salida aproximada', '3 horas', '2 horas'],
						['Actividad principal', '40 minutos al timón por lancha', '8 a 10 minutos de vuelo'],
						['En el agua', 'Arrecife y piscina natural', 'Despegue y aterrizaje en la lancha'],
					]),
					p(`En [Speed Boat](${tourDetailsHref(speed)}) el guía explica cómo manejar la lancha antes de salir. Si a los dos les hace ilusión conducir, pregunten si pueden cambiar de piloto durante el recorrido. Los minutos de conducción corresponden a la ruta completa.`),
					p(`En [parasailing](${tourDetailsHref(vuelo)}) subes al barco aunque solo te interese la vista desde el paracaídas. Si te preocupa el tiempo de navegación, pregunta cuántos turnos de vuelo habrá en tu salida.`),
				],
			},
			{
				title: 'Cómo calcular el precio para dos',
				blocks: [
					list(
						`**Lancha doble.** La tarifa de ${formatPrice(speed.price)} cubre las dos plazas. Con recogida en Bávaro el total orientativo es ${formatPrice(lancha.total)}.`,
						`**Parasailing.** La tarifa publicada para la modalidad en pareja es de ${formatPrice(vuelo.price)} por persona. Para los dos con recogida en Bávaro calcula ${formatPrice(desdeBavaro(vuelo).total)}.`,
					),
					p('Si viajas solo, solicita la tarifa individual antes de hacer la cuenta. Las fotos y los vídeos se pagan aparte en ambas salidas.'),
				],
			},
			{
				title: 'Si solo uno quiere volar',
				blocks: [
					p('Consulta si se admite un acompañante en el barco y cuánto pagaría. Si prefieren hacer juntos toda la actividad y a uno le incomoda la altura, en la lancha doble puede ir de pasajero.'),
				],
			},
			{
				title: 'Del timón a la máscara de snorkel',
				blocks: [
					p('Imagina que tú llevas semanas viendo vídeos de lanchas y tu pareja pregunta sobre todo por los peces. En la salida de Speed Boat hay un tramo para cada gusto. Primero aprendes los mandos en Playa Bávaro y sales en grupo siguiendo al guía por la costa hasta la piscina natural. Después llega el turno del arrecife.'),
					p('Allí cuentas con unos veinte minutos para mirar bajo el agua. La máscara y el tubo están incluidos. Si tienes equipo propio y prefieres usarlo, pregunta antes dónde guardarlo durante el trayecto. Si viajan solo con equipaje de mano y esa será su única salida de snorkel, pueden ahorrarse el espacio de las dos máscaras en la maleta.'),
					p('Si lo que más les apetece a ambos es pasar una mañana entera haciendo snorkel, fíjense en esos veinte minutos al comparar otras salidas al arrecife.'),
				],
			},
			{
				title: 'Qué vista quieren llevarse de Bávaro',
				blocks: [
					p('Piensa en la foto que te gustaría enseñar al volver. Desde la lancha, a ras del agua, puedes seguir con la vista la línea de palmeras mientras el guía marca el rumbo. Si quieres ver de una sola vez cómo se dibuja la playa junto a los hoteles, ese es el atractivo de subir en paracaídas.'),
					p('Hay otra foto que merece una pregunta antes de embarcar. Si quieren aparecer los dos suspendidos sobre el mar, averigüen quién toma las imágenes desde la cubierta, si se pueden ver antes de comprarlas y si el precio corresponde a una foto o al paquete completo. Si vuelan juntos, ninguno de los dos estará abajo para hacer esa toma.'),
				],
			},
		],
		faqs: [
			{ question: '¿Necesito licencia náutica para la lancha?', answer: 'Puedes conducir con las instrucciones del guía sin presentar una licencia náutica.' },
			{ question: '¿De qué depende que volemos juntos?', answer: 'La tripulación valora el peso combinado y el viento. Si viajar juntos es indispensable, consulta las opciones para tu fecha antes de pagar.' },
		],
	});
}

if (party && safari && saona && speed) {
	viajeros.push({
		slug: 'excursiones-con-ninos-en-punta-cana',
		silo: 'general',
		intent: 'planificar',
		title: 'Excursiones con niños en Punta Cana según el ritmo de tu familia',
		description: 'Compara una salida corta por Bávaro, un safari en camión y un día en Saona. Revisa edades, tarifas infantiles y tiempos de traslado desde el hotel.',
		answer: 'Si tus hijos todavía duermen la siesta, empieza por una salida corta desde Bávaro. Para niños curiosos que disfrutan cambiando de paisaje, el safari combina campo y playa. Reserva Saona para un día en que toda la familia pueda madrugar y pasar varias horas entre carretera y barco.',
		sections: [
			{
				title: 'Qué cabe en medio día y qué ocupa el día entero',
				blocks: [
					table(['Excursión', 'Duración orientativa', 'Qué valorar en familia'], [
						[`[Party Boat](${tourDetailsHref(party)})`, '3 horas de barco', 'Música a bordo y paradas para bañarse'],
						[`[Safari](${tourDetailsHref(safari)})`, '8 horas', 'Trayectos en camión, campo y playa Macao'],
						[`[Saona en catamarán](${tourDetailsHref(saona)})`, '10 horas', 'Carretera hasta Bayahíbe y regreso de la isla en lancha'],
					]),
					p('El barco de Bávaro admite niños y tiene ambiente de fiesta. Si a tu hijo le molesta la música alta, quizá disfrute más con las paradas del safari, aunque dure más. Allí pueden conocer una casa de campo, ver cómo se prepara el cacao y almorzar juntos antes de volver al hotel.'),
					p('Para Saona, piensa en la vuelta. Después del buffet y la playa todavía quedan la lancha, la parada en la piscina natural y el trayecto al hotel. Deja libre la primera parte de la mañana siguiente.'),
				],
			},
			{
				title: 'Cómo saber cuánto paga cada niño',
				blocks: [
					p('Anota la edad que tendrá cada menor el día de la excursión. La edad mínima para participar y la franja de precio infantil son dos datos distintos. Incluso entre rutas a la misma isla pueden cambiar las tarifas.'),
					...(saona.childPrice ? [p(`Por ejemplo, en Saona en catamarán un menor de ${saona.childPrice.fromAge} a ${saona.childPrice.toAge} años paga ${formatPrice(saona.childPrice.amount)}. Dos adultos y un niño de esa franja suman **${formatPrice(2 * saona.price + saona.childPrice.amount)} antes del traslado**. Selecciona después el hotel para ver el total familiar.`)] : []),
				],
			},
			{
				title: 'Tres preguntas antes de salir del hotel',
				blocks: [
					list(
						'¿La recogida es en recepción o hay que caminar hasta la entrada del complejo?',
						'¿En qué paradas hay baños y a qué hora se sirve el almuerzo?',
						'Si llevamos cochecito, ¿se puede guardar durante la navegación y dónde lo recuperamos?',
					),
				],
			},
			{
				title: 'Una misión para cada parada del safari',
				blocks: [
					p('Si tus hijos preguntan cuánto falta apenas arranca el camión, dales una hoja doblada en cuatro. En cada cuadro pueden dibujar algo que quieran contar a la vuelta. En Higüey, empiecen por buscar la forma del arco de la basílica de Nuestra Señora de la Altagracia. Se ve desde fuera y entrar al templo tiene un coste aparte.'),
					p('En Anamuya, pídele al mayor que averigüe de dónde sale el chocolate y al pequeño que dibuje algo de la casa de campo que le gustaría tener en casa. Después del almuerzo queda una pregunta para el guía en la parada del río Maimón. ¿Hacia dónde va el agua?'),
					p('Guarda el último cuadro para playa Macao. Al volver al hotel, deja que ellos cuenten la excursión siguiendo sus dibujos. A veces la mejor historia del día sale de una parada que tú apenas habías mirado en el itinerario.'),
				],
			},
			{
				title: 'La mochila para el último tramo de vuelta',
				blocks: [
					p('Piensa en el momento de subir al transporte con dos niños recién salidos del agua. Uno quiere quitarse el bañador y el otro tiene la toalla llena de arena. Si toda la ropa va junta al fondo de la mochila, acabas vaciándola en la playa.'),
					p('Prepara una bolsa por niño con su ropa interior y una muda completa. Ponles el nombre o elige colores que reconozcan. Guarda aparte otra bolsa para lo mojado y deja arriba una camiseta seca para ti. Así, cuando toque recoger, cada uno sabe qué buscar y la ropa de vuelta sigue seca aunque la toalla haya acabado empapada.'),
				],
			},
		],
		faqs: [
			{ question: '¿Hay que incluir al bebé en la reserva?', answer: 'Indica que viaja un bebé y su edad aunque no veas un precio específico. Confirma con el equipo las plazas y las condiciones del traslado.' },
			{ question: '¿Hay lancha para dos adultos y dos niños?', answer: `Speed Boat ofrece una opción familiar por consulta. La edad mínima publicada es de ${speed.minAge} años. Confirma las cuatro plazas antes de reservar.` },
		],
	});
}

if (saona && speed && coco && isla && lancha && noche) {
	const dosDias = lancha.total + isla.total;
	const anticipo = lancha.depositAmount + isla.depositAmount;
	viajeros.push({
		slug: 'presupuesto-excursiones-punta-cana-en-pareja',
		silo: 'general',
		intent: 'planificar',
		title: 'Presupuesto de excursiones en Punta Cana para dos',
		description: 'Calcula lo que cuestan Saona, Speed Boat y Coco Bongo en pareja con traslado desde Bávaro. Compara anticipos y saldos para dos o tres salidas.',
		answer: `Para dos adultos con recogida en Bávaro, Saona en catamarán y una lancha doble en Speed Boat suman unos ${formatPrice(dosDias)}. Si eliges pagar por adelantado solo los anticipos, reservas ambas por ${formatPrice(anticipo)} y quedan ${formatPrice(dosDias - anticipo)} pendientes entre las dos excursiones.`,
		sections: [
			{
				title: 'Cuánto pagarían los dos en cada salida',
				blocks: [
					p('Estas cuentas usan las tarifas publicadas para dos adultos en un hotel de la zona de Bávaro, sin descuentos, seguro ni compras opcionales. Todos los importes de la tabla son para la pareja y el total ya incluye el traslado.'),
					table(['Excursión', 'Total', 'Anticipo', 'Saldo'], [
						[`[Saona](${tourDetailsHref(saona)})`, formatPrice(isla.total), formatPrice(isla.depositAmount), formatPrice(isla.balanceAmount)],
						[`[Speed Boat](${tourDetailsHref(speed)})`, formatPrice(lancha.total), formatPrice(lancha.depositAmount), formatPrice(lancha.balanceAmount)],
						[`[Coco Bongo](${tourDetailsHref(coco)})`, formatPrice(noche.total), formatPrice(noche.depositAmount), formatPrice(noche.balanceAmount)],
					]),
					p(`En Saona hay dos plazas de ${formatPrice(saona.price)} y se suman ${formatPrice(isla.pickupTotal)} por recoger a ambos en Bávaro. La lancha cuesta ${formatPrice(speed.price)} por las dos plazas y el traslado añade ${formatPrice(lancha.pickupTotal)} por lancha. En Coco Bongo la recogida en esa zona viene incluida con las entradas Open Bar.`),
				],
			},
			{
				title: 'Dos maneras de repartir el presupuesto',
				blocks: [
					p(`**Un día de isla y una mañana en Bávaro.** Si reservan primero Saona, adelantan ${formatPrice(isla.depositAmount)}. Al añadir la lancha doble, pagan otros ${formatPrice(lancha.depositAmount)}. Guarden por separado los saldos de cada salida para saber cuánto llevar cada día.`),
					p(`**Las dos salidas y una noche de espectáculo.** Con Coco Bongo el viaje suma ${formatPrice(dosDias + noche.total)} en excursiones. Al reservar las tres con anticipo, pagan ${formatPrice(anticipo + noche.depositAmount)} y quedan ${formatPrice(dosDias - anticipo + noche.balanceAmount)} pendientes. Dejen la mañana siguiente al espectáculo para descansar.`),
				],
			},
			{
				title: 'Cómo ajustar las cifras a tu hotel',
				blocks: [
					list(
						'Elige la fecha y busca el nombre del hotel en cada excursión. Dos resorts de Punta Cana pueden pertenecer a zonas de recogida distintas.',
						'Si el traslado figura pendiente, pide el importe antes de cerrar tu presupuesto.',
						'Separa lo que quieras gastar en fotos, recuerdos o bebidas adicionales. Revisa el resumen de cada reserva antes de pagar.',
					),
				],
			},
			{
				title: 'Si fijan un límite de gasto para las dos salidas',
				blocks: [
					p(`Supongamos que apartan **${formatPrice(dosDias + 30)} para los dos** y que Saona es la única excursión que tienen clara. Al descontar los ${formatPrice(isla.total)} del día de isla les quedan ${formatPrice(lancha.total + 30)} para el resto de los planes. Ahí ya pueden decidir qué hacer con la segunda salida.`),
					p(`Si eligen la lancha, aún tendrán ${formatPrice(30)} para gastos opcionales entre los dos. Si cambian esa mañana por una noche en Coco Bongo, las dos excursiones pasarían a costar ${formatPrice(isla.total + noche.total)}. Comparen esa cifra con el límite que se habían puesto antes de elegir la fecha.`),
					p('Hagan la misma prueba si encuentran una tarifa con salida desde el embarque. Para saber si les conviene, añadan a la cuenta el viaje de ida y el de vuelta para los dos. Un taxi compartido se cuenta una vez por trayecto.'),
				],
			},
			{
				title: 'Cómo dividir los pagos si uno adelanta las reservas',
				blocks: [
					p(`Imagina que tú pagas con tu tarjeta los anticipos de Saona y Speed Boat. Al revisar los pagos del viaje, tu pareja te pregunta cuánto te debe. Si reparten los gastos a medias, a cada uno le corresponden ${formatPrice(dosDias / 2)} por las dos salidas. Tú ya habrás puesto ${formatPrice(anticipo)}.`),
					p(`Una forma sencilla de cuadrarlo es que tu pareja te pase ahora ${formatPrice(anticipo / 2)}, su mitad de los anticipos. Después, cada uno aparta ${formatPrice(isla.balanceAmount / 2)} para Saona y ${formatPrice(lancha.balanceAmount / 2)} para la lancha. Si uno paga el saldo completo el día de la excursión, el otro ya sabe cuánto devolverle. Anoten juntos ese pago en el móvil para que al final del viaje sepan qué queda por repartir.`),
				],
			},
		],
		faqs: [
			{ question: '¿El anticipo se suma al total?', answer: 'El anticipo forma parte del precio. Réstalo del total para calcular el saldo que queda por pagar.' },
			{ question: '¿Podemos dejar todo pagado antes del viaje?', answer: 'Sí. Elige el pago completo en cada reserva y comprueba que la recogida de tu hotel figure confirmada en el resumen.' },
		],
	});
}
