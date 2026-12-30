import { formatPrice } from '../../lib/format';
import { inlineMarkdown } from '../../lib/guides/inline-markdown';
import { destinationHref } from '../tours/destinations';
import { clockLabel, scheduleWhen, tourDetails, tourDetailsHref } from '../tours/tours';
import { santoContentDate, santoDurationLabel, santoFamilyFare, santoVipPassengers } from '../tours/santo-domingo';
import type { GuideContent } from './guide-content';

export const zonaColonialSlug = 'que-ver-en-la-zona-colonial';

export const needsZonaColonialUpdate = (slug: string, updatedAt: Date) => slug === zonaColonialSlug && updatedAt < santoContentDate;

const paragraph = (text: string) => ({ type: 'paragraph' as const, html: inlineMarkdown(text) });

export function reviseZonaColonial(content: GuideContent): GuideContent {
	const classic = tourDetails.find((tour) => tour.productKey === 'santo-domingo/clasica');
	const vip = tourDetails.find((tour) => tour.productKey === 'santo-domingo/vip');
	if (!classic || !vip) return content;

	const href = destinationHref(classic.destination);
	const classicLink = `[Clásica](${tourDetailsHref(classic)})`;
	const vipLink = `[VIP](${tourDetailsHref(vip)})`;

	const sections = content.sections.map((section) => {
		switch (section.title) {
			case 'Qué ver en la Zona Colonial, calle a calle':
				return {
					...section,
					blocks: [
						paragraph('El paseo del mapa es de ida. Si tienes **una hora**, sigue las tres primeras paradas y termina en el parque Colón. Con media hora más puedes seguir por El Conde. Si tienes que volver a la plaza de España, reserva tiempo para desandar el camino.'),
						paragraph('**Plaza de España.** Aléjate unos pasos del Alcázar de Colón hasta que veas los dos pisos de arcos en una sola mirada. Fue la casa de Diego Colón y María de Toledo. Si te apetece entrar, empieza aquí la mañana y consulta antes el horario del museo.'),
						paragraph('**Calle Las Damas.** Baja desde la plaza y, a la altura de la calle Las Mercedes, busca la fachada de ladrillo de la [Capilla de los Remedios](https://es.godominicanrepublic.com/que-hacer/capilla-de-los-remedios). Es fácil pasar de largo si vas mirando el mapa. Sigue por Las Damas hasta la entrada de la Fortaleza Ozama.'),
						paragraph('**Parque Colón y Catedral Primada.** Desde el parque ves un costado de la Catedral. Dale la vuelta por la calle Arzobispo Meriño para ver la portada principal. Si vas con niños, el parque es un buen sitio para hacer una pausa antes del último tramo.'),
						paragraph('**Calle El Conde.** A la altura del parque puedes tomar la peatonal hacia la Puerta del Conde, donde se proclamó la independencia dominicana en 1844. Si prefieres sentarte a tomar un café, quédate cerca del parque y termina el paseo allí.'),
						paragraph('**¿Qué puedes ver gratis?** Las plazas, las calles y las fachadas de este recorrido. Las visitas al interior del Alcázar, la Fortaleza y la Catedral requieren entrada. Elige una de las tres si quieres recorrerla con calma.'),
					],
				};
			case 'Qué entra en la Clásica y qué suma la VIP':
				return {
					...section,
					blocks: [
						paragraph(`Las dos [excursiones a Santo Domingo desde Punta Cana](${href}) incluyen Los Tres Ojos, un paseo con guía y el almuerzo. Si disfrutas más callejeando, la **${classicLink}** cuesta desde ${formatPrice(classic.price)} por persona. Si quieres visitar el Alcázar y la Catedral por dentro, la **${vipLink}** cuesta desde ${formatPrice(vip.price)} por persona.`),
						{
							type: 'table' as const,
							head: ['En la excursión', 'Clásica', 'VIP'],
							rows: [
								['Alcázar y Catedral', 'Por fuera', 'Visita guiada interior'],
								['Transporte', 'Autobús', `Minibús compartido, hasta ${santoVipPassengers} personas`],
								['Almuerzo', 'Buffet, bebidas aparte', 'Restaurante con una bebida'],
								['Anticipo por persona', formatPrice(classic.deposit), formatPrice(vip.deposit)],
							],
						},
						paragraph('El anticipo se descuenta del precio de la excursión. El resto puedes pagarlo el día de la salida.'),
						paragraph(`${santoFamilyFare} La recogida está incluida en Bávaro y Arena Gorda. Para saber cuánto pagará tu grupo, [compara el precio desde tu hotel](${href}#comparar).`),
					],
				};
			case 'Cuánto se camina y cómo va el día':
				return {
					...section,
					blocks: [
						paragraph('El paseo con guía cubre unos **2 km a pie**. Hay tramos de adoquines irregulares. Los Tres Ojos queda al otro lado del río Ozama y se visita antes de empezar a caminar por la Zona Colonial.'),
						paragraph('El horario habitual deja **unas cinco horas en la Zona Colonial**. El paseo empieza hacia las 11:00 y el almuerzo es sobre las 13:00. En ambas excursiones, el tiempo libre suele ir de las 14:30 a las 16:00.'),
						paragraph('Esos 90 minutos después de comer coinciden con la duración del mapa, pero ya habrás recorrido buena parte del centro con el guía. Aprovecha para volver al rincón que te gustó o pasear por El Conde. Antes de separarte del grupo, confirma el punto de encuentro y calcula la vuelta hasta allí.'),
						paragraph(`Desde Punta Cana, calcula **${santoDurationLabel(classic)}**. En la Clásica te recogemos entre las ${clockLabel(classic.pickupFrom)} y las ${clockLabel(classic.pickupTo)}. La vuelta al hotel suele ser hacia las ${clockLabel(classic.returnAt)}, según el tráfico.`),
					],
				};
			case 'Qué ropa llevar para la Catedral y el calor':
				return {
					...section,
					blocks: [
						paragraph('Para entrar en la Catedral, lleva **hombros y rodillas cubiertos**. Si vas de tirantes, guarda una camisa ligera en la mochila para ponértela antes de entrar.'),
						paragraph('Para el empedrado de la Zona Colonial y las escaleras de Los Tres Ojos, te vendrán bien unos tenis o unas sandalias sujetas al talón. Al bajar del autobús, acuérdate de llevar agua y una gorra para el paseo de mediodía.'),
					],
				};
			case 'Qué días ir y cómo reservar':
				return {
					...section,
					blocks: [
						paragraph(`La Clásica sale ${scheduleWhen(classic.days)} y la VIP, ${scheduleWhen(vip.days)}. Si solo tienes un día libre, consulta las plazas en la ficha de la excursión antes de organizar el resto del viaje.`),
						paragraph('Si vas por libre, confirma los horarios de los museos y el acceso turístico a la Catedral, sobre todo los días de culto. Si viajas con el grupo y te interesa especialmente una visita interior, pregunta por posibles cierres antes de reservar.'),
						paragraph('En [cómo reservar]({{howToBookHref}}) puedes ver los pasos para elegir la fecha y el hotel. Si tus planes pueden cambiar, revisa las [condiciones del seguro de cancelación]({{cancellationsHref}}).'),
					],
				};
			default:
				return section;
		}
	});

	return {
		answer: 'En 90 minutos puedes ver por fuera el Alcázar de Colón, la Fortaleza Ozama y la Catedral Primada, y terminar en la Puerta del Conde. Si quieres entrar a los monumentos, reserva la mañana. Desde Punta Cana, cuenta con un día completo para la excursión.',
		sections,
		tour: content.tour && {
			...content.tour,
			note: `Si quieres visitar por dentro la Catedral y el Alcázar de Colón, la VIP incluye las dos entradas. El minibús lleva hasta ${santoVipPassengers} pasajeros.`,
		},
		faqs: content.faqs.map((faq) => {
			if (faq.question.startsWith('¿Cuánto tiempo hace falta')) {
				return { ...faq, answer: 'Para un paseo por las calles y plazas calcula una hora y media. Si quieres entrar a la Catedral y visitar el Alcázar, dedica la mañana entera y comprueba los horarios de cada lugar.' };
			}
			if (faq.question.startsWith('¿Hay que pagar entrada')) {
				return {
					...faq,
					answer: 'Pasear por las calles y plazas es gratis. La VIP incluye las entradas al Alcázar de Colón y a la Catedral. En la Clásica ves ambos edificios desde fuera. Si vas por libre, compra las entradas de los lugares que quieras visitar.',
				};
			}
			if (faq.question.includes('silla de ruedas')) {
				return {
					question: '¿Cómo es el recorrido en silla de ruedas?',
					answer: 'Hay adoquines irregulares en la Zona Colonial y escaleras para bajar a las cuevas de Los Tres Ojos. Antes de reservar, consulta con el equipo si el vehículo admite tu silla y qué parte del recorrido puedes hacer.',
				};
			}
			return faq;
		}),
	};
}
