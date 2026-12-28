import { santoContentDate, santoFamilyFare, santoVipPassengers } from '../tours/santo-domingo';
import type { PillarContent } from './types';
import {
	clockLabel,
	formatPrice,
	guidePath,
	isGuidePublished,
	link,
	pillarPath,
	priceFromBavaro,
	routes,
	scheduleWhen,
	tourOf,
	tourPath,
} from './kit';

const clasica = tourOf('santo-domingo/clasica');
const vip = tourOf('santo-domingo/vip');
const commonDays = clasica.days.filter((day) => vip.days.includes(day));
const priceGap = vip.price - clasica.price;
const guideSlug = 'que-ver-en-la-zona-colonial';
const guideLink = isGuidePublished(guideSlug) ? ` Consulta ${link(guidePath(guideSlug), 'qué ver en la Zona Colonial')} para preparar el paseo.` : '';
const compareLink = link(`${pillarPath('santo-domingo')}#comparar`, 'calcula el total para tu grupo');
const classicTotal = priceFromBavaro(clasica);
const vipTotal = priceFromBavaro(vip);
const prices = classicTotal !== undefined && vipTotal !== undefined
	? `Desde Bávaro, la Clásica cuesta ${formatPrice(classicTotal)} y la VIP, ${formatPrice(vipTotal)} por persona.`
	: `La Clásica cuesta desde ${formatPrice(clasica.price)} y la VIP, desde ${formatPrice(vip.price)} por persona.`;

export const santoDomingoAnswer = `${prices} Ambas incluyen Los Tres Ojos y almuerzo. La VIP añade la entrada al Alcázar y a la Catedral.`;

function timeAt(stop: RegExp) {
	const time = clasica.itinerary.find(({ title }) => stop.test(title))?.time;
	return time && /^([01]?\d|2[0-3]):[0-5]\d$/.test(time) ? clockLabel(time) : undefined;
}

function stopDuration(start?: string, end?: string) {
	if (!start || !end) return undefined;
	const toMinutes = (time: string) => {
		const [hours, minutes] = time.split(':').map(Number);
		return hours * 60 + minutes;
	};
	const minutes = toMinutes(end) - toMinutes(start);
	if (minutes <= 0) return undefined;
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(' ');
}

const caves = timeAt(/tres ojos/i);
const walk = timeAt(/zona colonial.*(a pie|paseo)|paseo.*zona colonial/i);
const freeTime = timeAt(/calle el conde|tiempo libre/i);
const departure = timeAt(/regreso|vuelta a punta cana/i);
const cityDuration = stopDuration(caves, departure);
const sharedSchedule = clasica.pickupFrom === vip.pickupFrom && clasica.pickupTo === vip.pickupTo && clasica.returnAt === vip.returnAt;
const schedule = clasica.pickupFrom && clasica.pickupTo && clasica.returnAt
	? `${sharedSchedule ? 'Te recogemos' : 'En la Clásica te recogemos'} entre las ${clockLabel(clasica.pickupFrom)} y las ${clockLabel(clasica.pickupTo)} y vuelves al hotel hacia las ${clockLabel(clasica.returnAt)}.`
	: 'Reserva el día completo para ir a la capital.';

export const pillar: PillarContent = {
	seoTitle: 'Excursión a Santo Domingo desde Punta Cana',
	heading: 'Excursiones a Santo Domingo desde Punta Cana',
	description: `${prices} Ambas incluyen Los Tres Ojos y almuerzo. Compara entradas y días de salida.`,
	imageAlt: 'Fachada del Alcázar de Colón frente a una plaza empedrada en la Zona Colonial',
	comparisonTitle: '¿Cuánto cuesta ir a Santo Domingo?',
	overviewTitle: 'Cómo es un día en Santo Domingo',
	sections: [
		{
			title: 'De Punta Cana a Los Tres Ojos',
			blocks: [
				{
					type: 'paragraph',
					html: `${schedule} La hora exacta de recogida depende de tu hotel. Busca tu alojamiento en las ${link(routes.pickupZones, 'zonas de recogida')} y ${compareLink}.`,
				},
				{
					type: 'paragraph',
					html: 'Antes de cruzar el río Ozama, hacemos la primera parada en Los Tres Ojos. Son cuevas abiertas al cielo. Para llegar a los lagos de agua dulce hay que bajar por escaleras.',
				},
			],
		},
		{
			title: 'Qué ves en la Zona Colonial',
			blocks: [
				{
					type: 'paragraph',
					html: `El paseo a pie recorre unos 2 km. En la calle Las Damas pasas junto a la Fortaleza Ozama y en la plaza de España ves los dos pisos de arcos del Alcázar de Colón. La Catedral Primada da al parque Colón.${guideLink}`,
				},
				{
					type: 'paragraph',
					html: 'Después de comer tienes tiempo libre en la calle El Conde. Puedes tomar un café cerca del parque Colón o recorrer las tiendas de ámbar y larimar antes de volver a Punta Cana.',
				},
			],
		},
		{
			title: '¿Clásica o VIP?',
			blocks: [
				{
					type: 'paragraph',
					html: `Si te apetece recorrer las calles y ver los monumentos por fuera, la ${link(tourPath(clasica), 'excursión Clásica')} incluye el paseo con guía y un buffet dominicano.`,
				},
				{
					type: 'paragraph',
					html: `En la ${link(tourPath(vip), 'excursión VIP')} viajas en minibús con un grupo reducido, visitas el Alcázar y la Catedral por dentro y almuerzas en un restaurante con una bebida incluida.${priceGap > 0 ? ` Son ${formatPrice(priceGap)} más por persona que en la Clásica, sin contar suplementos.` : ''}`,
				},
			],
		},
		{
			title: 'Qué llevar para el paseo',
			blocks: [
				{
					type: 'paragraph',
					html: 'Lleva calzado cómodo para el empedrado y las escaleras de las cuevas. Si vas a entrar en la Catedral, elige ropa que cubra los hombros y las rodillas. Una gorra y agua te vendrán bien durante el paseo del mediodía.',
				},
			],
		},
	],
	facts: [
		...(cityDuration ? [{ label: 'En Santo Domingo', value: `${cityDuration} aprox.`, note: `Clásica, de ${caves} a ${departure}` }] : []),
		...(walk ? [{ label: 'Paseo por la Zona Colonial', value: `Desde las ${walk} aprox.` }] : []),
		{ label: 'Recorrido a pie', value: 'Unos 2 km por la Zona Colonial' },
		...(freeTime && departure ? [{ label: 'Tiempo libre en la Clásica', value: `De ${freeTime} a ${departure} aprox.` }] : []),
	],
	faqs: [
		{
			question: '¿Cuánto se tarda de Punta Cana a Santo Domingo?',
			answer: 'Desde Bávaro son unos 190 km y unas dos horas y media de carretera sin paradas. Cuenta con algo más de tiempo para recoger al resto del grupo y por el tráfico al entrar en la capital.',
		},
		{
			question: '¿Vale la pena la excursión a Santo Domingo desde Punta Cana?',
			answer: 'Reserva un día entero. Si quieres conocer la historia de la capital, en una sola salida puedes visitar las cuevas y recorrer el casco antiguo a pie. Si prefieres pasar poco tiempo en carretera, ten en cuenta que solo los trayectos de ida y vuelta suman unas cinco horas.',
			link: { label: 'Cuántas excursiones hacer en una semana', href: guidePath('cuantas-excursiones-hacer-en-punta-cana') },
		},
		{
			question: '¿Qué días sale cada excursión a Santo Domingo?',
			answer: `La Clásica sale ${scheduleWhen(clasica.days)} y la VIP, ${scheduleWhen(vip.days)}.${commonDays.length ? ` Las dos coinciden ${scheduleWhen(commonDays)}.` : ''} Consulta las plazas en el calendario de cada excursión.`,
			link: { label: 'Ver fechas de Santo Domingo Clásica', href: tourPath(clasica) },
		},
		{
			question: '¿La excursión VIP es privada?',
			answer: `En la VIP compartes el minibús y el guía con otros viajeros. El grupo es de hasta ${santoVipPassengers} personas.`,
			link: { label: 'Ver fechas de Santo Domingo VIP', href: tourPath(vip) },
		},
		{
			question: '¿Cuánto pagan los niños en la Clásica y en la VIP?',
			answer: `${santoFamilyFare} La Clásica cuesta ${formatPrice(clasica.price)} y la VIP, ${formatPrice(vip.price)} por persona. El suplemento de recogida depende de la zona de tu hotel.`,
		},
		{
			question: '¿Se puede ir a Santo Domingo por libre?',
			answer: 'Sí. Hay autobuses de línea desde Bávaro hasta la capital. Para ver también Los Tres Ojos, organiza ese traslado por separado. El parque y la Zona Colonial quedan en orillas opuestas del río Ozama.',
		},
	],
	cta: {
		title: 'Elige tu día en la capital',
		text: 'Consulta las plazas en cada excursión. Si tienes dudas sobre la recogida, escríbenos con el nombre de tu hotel y la fecha.',
		whatsappMessage: 'Hola, quiero ir a Santo Domingo el [fecha]. Me hospedo en [hotel].',
	},
	updatedAt: santoContentDate,
};
