import { describe, expect, it } from 'vitest';
import { hotelDuration } from './duration';

describe('tiempo estimado entre recogida y regreso', () => {
	const trip = { pickupFrom: '07:00', pickupTo: '08:00', returnAt: '17:30', durationCategory: 'full-day' } as const;
	it('respeta los minutos y las salidas sin intervalo', () => {
		expect(hotelDuration(trip)).toBe('9 h 30–10 h 30');
		expect(hotelDuration({ ...trip, pickupTo: '07:00' })).toBe('10 h 30');
		expect(hotelDuration({ ...trip, returnAt: '17:00' })).toBe('9–10 h');
	});
	it('permite volver de madrugada tras una salida nocturna', () => {
		expect(hotelDuration({ pickupFrom: '21:30', pickupTo: '22:00', returnAt: '03:00', durationCategory: 'night' })).toBe('5 h–5 h 30');
	});
	it('omite ventanas imposibles o incompletas', () => {
		for (const returnAt of ['', '03:00', '24:30', '08:00']) expect(hotelDuration({ ...trip, returnAt })).toBeUndefined();
	});
});
