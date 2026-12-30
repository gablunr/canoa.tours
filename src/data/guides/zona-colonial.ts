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
						paragraph('Si solo tienes **una hora**, empieza en el parque Colón. Rodea la Catedral, camina hasta la calle Las Damas y sigue hacia la plaza de España para ver el Alcázar. Deja las visitas por dentro para cuando tengas una mañana entera.'),
						paragraph('El **Alcázar de Colón** fue la casa de Diego Colón y María de Toledo. Desde la plaza de España se ven las dos galerías de arcos de la fachada. Si quieres entrar al museo, comprueba los horarios antes de salir.'),
						paragraph('En la **calle Las Damas**, busca la entrada a la Fortaleza Ozama. Si te interesa la historia militar de la ciudad, puedes comprar una entrada para recorrerla por tu cuenta.'),
						paragraph('La **Catedral Primada de América** está junto al parque Colón. La fachada que da al parque es lateral. Para ver la portada principal, dobla la esquina hacia la calle Arzobispo Meriño.'),
						paragraph('Al otro lado del parque empieza el tramo peatonal de la **calle El Conde**, con cafés y tiendas de ámbar y larimar. Si caminas hasta la Puerta del Conde, llegarás al lugar donde se proclamó la independencia dominicana en 1844.'),
					],
				};
			case 'Qué entra en la Clásica y qué suma la VIP':
				return {
					...section,
					blocks: [
						paragraph(`Las dos [excursiones a Santo Domingo desde Punta Cana](${href}) incluyen la entrada a Los Tres Ojos y el almuerzo. Elige según los monumentos que quieras ver por dentro.`),
						paragraph(`La **${classicLink}** cuesta desde ${formatPrice(classic.price)} por persona. Viajas en autobús, ves el Alcázar y la Catedral por fuera y almuerzas en un buffet dominicano. Las bebidas del almuerzo se pagan aparte.`),
						paragraph(`La **${vipLink}** cuesta desde ${formatPrice(vip.price)} por persona. Compartes el minibús con un grupo de hasta ${santoVipPassengers} personas. Entras al Alcázar y a la Catedral y almuerzas en un restaurante con una bebida incluida.`),
						paragraph(santoFamilyFare),
						paragraph(`La recogida está incluida en Bávaro y Arena Gorda. Si te alojas en otra zona, [compara el precio desde tu hotel](${href}#comparar).`),
					],
				};
			case 'Cuánto se camina y cómo va el día':
				return {
					...section,
					blocks: [
						paragraph('El paseo con guía cubre unos **2 km a pie**. Hay tramos de adoquines irregulares. Los Tres Ojos queda al otro lado del río Ozama y se visita antes de empezar a caminar por la Zona Colonial.'),
						paragraph('El programa habitual deja **unas cinco horas en la Zona Colonial**, de 11:00 a 16:00. Después del paseo y del almuerzo, tanto en la Clásica como en la VIP tienes una hora y media para recorrer El Conde por tu cuenta. Si quieres visitar un museo, pregunta antes dónde y a qué hora se reúne el grupo.'),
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
						paragraph(`La Clásica sale ${scheduleWhen(classic.days)}. La VIP sale ${scheduleWhen(vip.days)}. Consulta las plazas para tu fecha antes de organizar el resto del viaje.`),
						paragraph('Si vas por libre, confirma los horarios de los museos y el acceso turístico a la Catedral, sobre todo los días de culto. Si viajas con el grupo y te interesa especialmente una visita interior, pregunta por posibles cierres antes de reservar.'),
						paragraph('En [cómo reservar]({{howToBookHref}}) puedes ver los pasos para elegir la fecha y el hotel. Si tus planes pueden cambiar, revisa las [condiciones del seguro de cancelación]({{cancellationsHref}}).'),
					],
				};
			default:
				return section;
		}
	});

	return {
		answer: 'Empieza en la plaza de España, baja por Las Damas y pasa por la Catedral antes de recorrer El Conde. Si vienes de excursión desde Punta Cana, pasarás unas cinco horas en el casco histórico, con el almuerzo y el paseo por El Conde incluidos.',
		sections,
		tour: content.tour && {
			...content.tour,
			note: `Si quieres visitar por dentro la Catedral y el Alcázar de Colón, la VIP incluye las dos entradas. El minibús lleva hasta ${santoVipPassengers} pasajeros.`,
		},
		faqs: content.faqs.map((faq) => {
			if (faq.question.startsWith('¿Cuánto tiempo hace falta')) {
				return { ...faq, answer: 'Para un paseo por las calles y plazas calcula una hora y media. Si quieres entrar a la Catedral y visitar el Alcázar, dedica la mañana entera y comprueba los horarios de cada lugar.' };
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
