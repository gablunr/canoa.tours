import { describe, expect, it } from 'vitest';
import { bookingGroupLimit } from './santo-domingo';

describe('Santo Domingo desde Punta Cana', () => {
	it('limita la VIP a 15 sin ampliar un límite inferior del catálogo ni modificar otras excursiones', () => {
		expect(bookingGroupLimit('santo-domingo/vip', null)).toBe(15);
		expect(bookingGroupLimit('santo-domingo/vip', 12)).toBe(12);
		expect(bookingGroupLimit('santo-domingo/vip', 30)).toBe(15);
		expect(bookingGroupLimit('santo-domingo/clasica', null)).toBeNull();
		expect(bookingGroupLimit('isla-saona/privada', 6)).toBe(6);
	});
});
