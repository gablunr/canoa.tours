import { afterEach, describe, expect, it, vi } from 'vitest';
import { track } from '@vercel/analytics';
import { trackSaonaConfirmation } from './saona-analytics';

vi.mock('@vercel/analytics', () => ({ track: vi.fn() }));

afterEach(() => {
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

describe('confirmación de Saona', () => {
	it('solo cuenta una vuelta confirmada del mismo tour sin enviar datos de la reserva', () => {
		const state = new Map([['canoa:saona:checkout', 'catamaran']]);
		vi.stubGlobal('sessionStorage', { getItem: state.get.bind(state), removeItem: state.delete.bind(state) });
		trackSaonaConfirmation('/isla-saona/privada');
		trackSaonaConfirmation('/samana/catamaran');
		expect(track).not.toHaveBeenCalled();
		trackSaonaConfirmation('/isla-saona/catamaran');
		trackSaonaConfirmation('/isla-saona/catamaran');
		expect(track).toHaveBeenCalledExactlyOnceWith('Saona reserva confirmada', { tour: 'catamaran' });
	});

	it('omite el evento cuando el almacenamiento no está disponible', () => {
		vi.stubGlobal('sessionStorage', { getItem: () => { throw new Error('Bloqueado'); } });
		expect(() => trackSaonaConfirmation('/isla-saona/catamaran')).not.toThrow();
		expect(track).not.toHaveBeenCalled();
	});
});
