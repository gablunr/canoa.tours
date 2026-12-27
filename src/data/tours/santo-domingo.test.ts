import { describe, expect, it } from 'vitest';
import { bookingGroupLimit, santoDurationLabel } from './santo-domingo';

describe('Santo Domingo desde Punta Cana', () => {
	it('calcula el intervalo de duración desde el hotel', () => {
		const timing = { pickupFrom: '06:00', pickupTo: '07:00', returnAt: '19:00' };
		expect(santoDurationLabel(timing)).toBe('12–13 h');
		expect(santoDurationLabel({ ...timing, pickupFrom: '07:00' })).toBe('12 h');
		expect(santoDurationLabel({ ...timing, pickupFrom: '06:30' })).toBe('12–12,5 h');
		expect(santoDurationLabel({ ...timing, pickupTo: '' })).toBe('Día completo');
		expect(santoDurationLabel({ ...timing, returnAt: '05:00' })).toBe('Día completo');
	});

	it('limita la VIP a 15 sin ampliar un límite inferior del catálogo ni modificar otras excursiones', () => {
		expect(bookingGroupLimit('santo-domingo/vip', null)).toBe(15);
		expect(bookingGroupLimit('santo-domingo/vip', 12)).toBe(12);
		expect(bookingGroupLimit('santo-domingo/vip', 30)).toBe(15);
		expect(bookingGroupLimit('santo-domingo/clasica', null)).toBeNull();
		expect(bookingGroupLimit('isla-saona/privada', 6)).toBe(6);
	});
});
