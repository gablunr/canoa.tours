import { cancellationNoticeLabel } from '../booking/booking-policy';
import { company } from '../site/company';
import type { DestinationId } from '../tours/destinations';

export const aboutIntro =
	`Desde ${company.headquarters.locality} gestionamos tu reserva y resolvemos tus dudas. En Punta Cana y Bayahíbe trabajamos con los operadores locales que te acompañan el día de la excursión.`;

export type TourGroupId = 'full-day' | 'half-day' | 'night';

export interface TourGroup {
	id: TourGroupId;
	title: string;
	text: string;
	destinationIds: DestinationId[];
}

export const tourGroups: TourGroup[] = [
	{
		id: 'full-day',
		title: 'De día completo',
		text: 'Visita Saona, Catalina o la Zona Colonial de Santo Domingo. En Samaná puedes combinar Cayo Levantado con la cascada El Limón o con Montaña Redonda.',
		destinationIds: ['isla-saona', 'samana', 'santo-domingo', 'isla-catalina'],
	},
	{
		id: 'half-day',
		title: 'Aventura',
		text: 'Dedica medio día a los buggies o a una actividad en el mar. Si tienes el día entero, recorre el campo en un camión de safari.',
		destinationIds: ['aventura'],
	},
	{
		id: 'night',
		title: 'Fiestas',
		text: 'Baila de día en un barco por la costa de Bávaro. Por la noche elige entre el espectáculo de Coco Bongo y la discoteca de Imagine Cave.',
		destinationIds: ['fiesta'],
	},
];

export const tourDetailsNote =
	'Cada ficha detalla el recorrido, los días de salida, los requisitos y el precio desde tu zona.';

export type AboutPromiseId = 'clear-prices' | 'cancellation' | 'someone-answers';

export interface AboutPromise {
	id: AboutPromiseId;
	title: string;
	text: string;
}

export const aboutPromises: AboutPromise[] = [
	{
		id: 'clear-prices',
		title: 'Precio desde tu hotel',
		text: 'Elige tu zona y verás cuánto cuesta la excursión con la recogida, cuánto adelantas al reservar y qué saldo queda.',
	},
	{
		id: 'cancellation',
		title: 'Opción de cancelar',
		text: `Con el seguro opcional puedes cambiar la fecha o cancelar hasta ${cancellationNoticeLabel} antes. Si cancelas, te devolvemos lo pagado por la excursión. El seguro no se reembolsa.`,
	},
	{
		id: 'someone-answers',
		title: 'Atención por WhatsApp',
		text: 'Antes de reservar, dinos las fechas y el hotel. Si ya tienes un boleto, envíanos el localizador para que podamos revisar tu reserva.',
	},
];
