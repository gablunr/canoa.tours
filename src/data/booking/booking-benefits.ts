import { cancellationInsurancePriceLabel, cancellationNoticeLabel } from './booking-policy';

export type BookingBenefitId = 'hotel-pickup' | 'deposit' | 'weather-reschedule' | 'cancellation-insurance';

export interface BookingBenefit {
	id: BookingBenefitId;
	title: string;
	text: string;
}

export const bookingBenefits: BookingBenefit[] = [
	{
		id: 'hotel-pickup',
		title: 'Te recogemos en tu hotel',
		text: 'Elige la zona de tu hotel para ver si el traslado está incluido o cuánto se suma al precio. En Saona, Catalina y Samaná se paga aparte. Si te alojas en Bayahíbe, consulta el punto de encuentro antes de reservar.',
	},
	{
		id: 'deposit',
		title: 'Reservas online con un depósito',
		text: 'Pagas una parte con tarjeta al reservar y el resto el día de la excursión, o todo de una vez si prefieres.',
	},
	{
		id: 'weather-reschedule',
		title: 'Si hace mal tiempo, cambiamos la fecha',
		text: 'Si el clima impide salir, movemos tu excursión al siguiente día disponible, sin costo.',
	},
	{
		id: 'cancellation-insurance',
		title: `Cancela o cambia la fecha hasta ${cancellationNoticeLabel} antes`,
		text: `Con el seguro de cancelación (${cancellationInsurancePriceLabel} por persona) lo haces tú desde tu reserva. Si cancelas, te devolvemos lo que pagaste por la excursión.`,
	},
];

export const bookingBenefitSummary = (benefit: BookingBenefit) => `${benefit.title}. ${benefit.text}`;
