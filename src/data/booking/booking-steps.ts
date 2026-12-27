export type BookingStepId = 'choose-tour' | 'pay-deposit' | 'get-pickup-time' | 'enjoy-tour';

export interface BookingStep {
	id: BookingStepId;
	title: string;
	text: string;
}

export const bookingSteps: BookingStep[] = [
	{
		id: 'choose-tour',
		title: 'Elige excursión y fecha',
		text: 'Consulta las plazas y elige tu hotel para calcular el precio con traslado.',
	},
	{
		id: 'pay-deposit',
		title: 'Paga online',
		text: 'Pagas con tarjeta un depósito y el resto el día de la excursión, o todo de una vez.',
	},
	{
		id: 'get-pickup-time',
		title: 'Recibe tu boleto',
		text: 'Te enviamos el boleto por email al reservar. Después te confirmamos la hora de recogida.',
	},
	{
		id: 'enjoy-tour',
		title: 'Disfruta del tour',
		text: 'Llega al punto de encuentro a la hora indicada. Si pagaste un depósito, abona el saldo ese día.',
	},
];

export const bookingStepSummary = (step: BookingStep, index: number) => `${index + 1}. ${step.title}. ${step.text}`;
