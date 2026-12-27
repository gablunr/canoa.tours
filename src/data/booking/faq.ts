import { formatPrice } from '../../lib/format';
import { cancellationInsurancePriceLabel, cancellationNoticeLabel } from './booking-policy';
import { departurePorts, distanceLabel } from '../tours/departure-ports';
import { findDestination } from '../tours/destinations';
import { pickupZonesLink, type NavLink } from '../site/navigation';

const fromPriceLabel = (id: Parameters<typeof findDestination>[0]) => formatPrice(findDestination(id).fromPrice);

export interface Faq {
	question: string;
	answer: string;
	link?: NavLink;
}

export const faqs: Faq[] = [
	{
		question: '¿Cuánto cuesta una excursión en Punta Cana?',
		answer:
			`En aventura, desde ${fromPriceLabel('aventura')} por plaza en parasailing doble. Un día completo en Isla Saona cuesta desde ${fromPriceLabel('isla-saona')} y en Samaná desde ${fromPriceLabel('samana')}.`,
	},
	{
		question: '¿Está incluida la recogida en el hotel?',
		answer:
			'Depende del tour y de la zona. En Bávaro, Samaná 3 Maravillas incluye la recogida y en Cayo Levantado y El Limón se paga aparte. Elige tu hotel para ver el total antes de reservar.',
		link: pickupZonesLink,
	},
	{
		question: '¿Desde dónde salen los barcos a Saona, Catalina y Samaná?',
		answer:
			`A Isla Saona se sale del puerto de ${departurePorts.saona.port}, a unos ${distanceLabel(departurePorts.saona)} de Punta Cana. Para Isla Catalina embarcas en el río ${departurePorts.catalina.port}, en La Romana. En la excursión de Cayo Levantado y El Limón, el barco sale de ${departurePorts.samana.port}.`,
	},
	{
		question: '¿Puedo pagar todo el día de la excursión?',
		answer:
			'Para reservar pagas con tarjeta un depósito o el total. Si eliges el depósito, pagas el saldo el día del tour, salvo en Seaquarium, donde se paga el día anterior.',
	},
	{
		question: '¿Qué pasa si llueve?',
		answer: 'Si el clima impide salir, tu excursión pasa al siguiente día disponible.',
	},
	{
		question: '¿Puedo cancelar o cambiar la fecha?',
		answer:
			`Sí, con el seguro de cancelación (${cancellationInsurancePriceLabel} por persona). Cancelas con reembolso de lo que pagaste por la excursión o cambias la fecha hasta ${cancellationNoticeLabel} antes, tú mismo desde tu reserva.`,
	},
	{
		question: '¿Pueden ir niños y embarazadas?',
		answer:
			'En cada ficha indicamos la edad mínima y las condiciones del operador para embarazadas. Si viajas con un bebé, usa el contador gratuito para avisarnos y confirma antes si puede acompañarte.',
	},
];

export const faqSummary = (faq: Faq) => `${faq.question} ${faq.answer}`;
