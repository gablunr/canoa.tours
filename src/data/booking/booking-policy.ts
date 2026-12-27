import { formatPrice } from '../../lib/format';

export const bookingPolicy = {
	cancellationInsurancePrice: 4.99,
	cancellationNoticeHours: 24,
	maxDateChanges: 2,
} as const;

const timesInWords = ['ninguna vez', 'una vez', 'dos veces', 'tres veces', 'cuatro veces', 'cinco veces'] as const;

export const cancellationInsurancePriceLabel = formatPrice(bookingPolicy.cancellationInsurancePrice);

export const cancellationNoticeLabel = `${bookingPolicy.cancellationNoticeHours} horas`;

export const maxDateChangesLabel = timesInWords[bookingPolicy.maxDateChanges];

export const savedCardNotice =
	`Si pagas el depósito, Stripe guarda tu tarjeta. Sin seguro de cancelación, cobraremos el saldo si no te presentas o cancelas con menos de ${cancellationNoticeLabel} de antelación.`;

export const termsVersion = '2026-12-27';
