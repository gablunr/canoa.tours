import type { ImageMetadata } from 'astro';
import whales from '../../assets/images/guias/ballenas.webp';
import lakes from '../../assets/images/guias/lagos.webp';
import safari from '../../assets/images/guias/safari.webp';
import boats from '../../assets/images/guias/barcos.webp';
import port from '../../assets/images/guias/puerto.webp';
import reef from '../../assets/images/guias/arrecife.webp';
import party from '../../assets/images/guias/fiesta.webp';
import flight from '../../assets/images/guias/vuelo.webp';
import family from '../../assets/images/guias/familia.webp';
import budget from '../../assets/images/guias/presupuesto.webp';

interface Postcard {
	image: ImageMetadata;
	alt: string;
	question: string;
	choices: [string, string][];
}

export const postcards: Partial<Record<string, Postcard>> = {
	'temporada-de-ballenas-en-samana': {
		image: whales,
		alt: 'Ilustración de una jorobada que levanta la cola en la bahía de Samaná',
		question: '¿Qué acabas de ver sobre el agua?',
		choices: [
			['Una nube blanca que se desvanece', 'Puede ser el soplo. Usa una montaña de la costa como referencia para indicar al resto del grupo hacia dónde mirar.'],
			['Una cola que asoma entera', 'La ballena se sumerge. Si lograste una foto de la parte inferior, amplíala y busca el dibujo de las manchas. Ayuda a identificar a cada jorobada.'],
		],
	},
	'que-ver-en-los-tres-ojos-desde-punta-cana': {
		image: lakes,
		alt: 'Ilustración de un lago en una cueva iluminada desde arriba',
		question: '¿Qué quieres captar con el móvil?',
		choices: [
			['El reflejo en el agua', 'Busca el punto donde las hojas se ven dos veces. Deja la orilla en medio de la foto y toca el reflejo en la pantalla para ajustar la luz.'],
			['La altura de la cueva', 'Gira el móvil en vertical. Incluye la escalera y pide a alguien de tu grupo que se detenga en el descanso para dar una idea de la escala.'],
		],
	},
	'safari-dominicano-o-buggies': {
		image: safari,
		alt: 'Ilustración de un camión de safari entre árboles de cacao',
		question: 'En Macao te queda barro en los zapatos. ¿De dónde vienes?',
		choices: [
			['De conducir por caminos de tierra', 'Eso suena a buggy. Si Macao es la parada que más te apetece, revisa la ruta antes de elegir vehículo. Hay salidas que recorren otra zona.'],
			['De una finca de cacao', 'Ese es el plan del safari. Guarda el nombre de lo que pruebes en la finca para reconocerlo después en una tienda.'],
		],
	},
	'saona-vip-o-first-class': {
		image: boats,
		alt: 'Ilustración de un catamarán junto a una playa de Saona',
		question: '¿Qué recuerdo de Saona quieres llevarte?',
		choices: [
			['Una foto en cada playa', 'Elige VIP. Prueba a hacer el mismo encuadre en las tres orillas y compara los tonos del agua. Guarda la cuarta foto para la piscina natural.'],
			['Una mañana a bordo del catamarán', 'First Class combina la ida en catamarán con servicio de mesa en la playa. Si solo te interesa navegar, compara también el precio del Catamarán clásico.'],
		],
	},
	'como-ir-a-isla-saona-desde-bayahibe': {
		image: port,
		alt: 'Ilustración del amanecer en un embarcadero de Bayahíbe',
		question: 'Quieres estar con el guía a las 7:15. ¿Cuánto tardas en llegar en coche?',
		choices: [
			['Unos 15 minutos', 'Sal a las 6:50 si calculas otros diez minutos para aparcar y caminar hasta el punto de encuentro.'],
			['Unos 45 minutos', 'Sal a las 6:20 con esos mismos diez minutos para aparcar y caminar. Adelanta la salida si aún tienes que buscar estacionamiento.'],
		],
	},
	'la-pared-o-el-acuario-snorkel-isla-catalina': {
		image: reef,
		alt: 'Ilustración de la vista del arrecife desde el agua con peces de colores',
		question: '¿Qué buscarías primero bajo el agua?',
		choices: [
			['Un banco de peces', 'Mira el espacio azul justo encima del coral. Si estás grabando, prueba a mantener el encuadre quieto y deja que los peces entren y salgan del plano.'],
			['Los detalles del coral', 'Busca los contrastes entre las formas redondeadas y las que parecen ramas o abanicos. Usa el zoom de la foto al volver al barco para distinguir los detalles.'],
		],
	},
	'coco-bongo-vs-imagine-vs-party-boat': {
		image: party,
		alt: 'Ilustración de una actuación aérea entre focos y confeti',
		question: 'Por fin coinciden todos. ¿Qué les apetece hacer?',
		choices: [
			['Ver un espectáculo', 'Coco Bongo. Elijan un punto de encuentro antes de que empiece el show por si se separan entre el público.'],
			['Bailar toda la noche', 'Imagine. Compartan el cartel de la fecha en el chat del grupo antes de comprar las entradas.'],
			['Salir en bañador', 'Party Boat. Lleven una muda seca para la vuelta y tendrán la noche libre para cenar juntos.'],
		],
	},
	'speed-boat-vs-parasailing': {
		image: flight,
		alt: 'Ilustración de un vuelo en parasailing sobre la costa de Bávaro',
		question: '¿Quién de los dos quiere llevar el mando?',
		choices: [
			['Los dos queremos conducir', 'En Speed Boat compartes la lancha. Antes de salir, pregunta al guía si podrán cambiar de conductor y en qué parada.'],
			['Preferimos mirar el paisaje', 'En parasailing la tripulación se ocupa de la lancha. Si les hace ilusión volar juntos, confirmen primero si las condiciones lo permiten.'],
		],
	},
	'excursiones-con-ninos-en-punta-cana': {
		image: family,
		alt: 'Ilustración de una familia explorando la orilla del mar',
		question: '¿A qué jugamos mientras esperamos en la playa?',
		choices: [
			['Detectives de colores', 'Elige tres tonos de azul. Que cada uno señale dónde acaba uno y empieza el siguiente. Vuelvan a mirar cuando pase una nube.'],
			['El misterio de las huellas', 'Dibujen una línea en la arena húmeda y dejen una pisada a cada lado. ¿Cuántas olas pasarán antes de que desaparezca la primera?'],
		],
	},
	'presupuesto-excursiones-punta-cana-en-pareja': {
		image: budget,
		alt: 'Ilustración de dos entradas, gafas de sol y una calculadora sobre una toalla',
		question: 'Una salida cuesta US$120 para dos y ya adelantaron US$40. ¿Qué queda por pagar?',
		choices: [
			['US$80 entre los dos', 'Exacto. El anticipo ya cubre una parte. Si pagaron US$20 cada uno, ahora les tocan US$40 por persona.'],
			['US$120 entre los dos', 'Esa cifra incluye los US$40 que ya pagaron. Quedan US$80. Si uno adelantó los US$40, puede poner US$20 más y el otro US$60 para quedar a mano.'],
		],
	},
};
