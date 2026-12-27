import { afterEach, describe, expect, it, vi } from 'vitest';
import { track } from '@vercel/analytics';
import { trackTourConfirmation } from './destination-analytics';

vi.mock('@vercel/analytics', () => ({ track: vi.fn() }));

afterEach(() => {
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

describe('confirmación de Saona', () => {
	it('solo cuenta una vuelta confirmada del mismo tour sin enviar datos de la reserva', () => {
		const state = new Map([['canoa:saona:checkout', 'catamaran']]);
		vi.stubGlobal('sessionStorage', { getItem: state.get.bind(state), removeItem: state.delete.bind(state) });
		trackTourConfirmation('/isla-saona/privada');
		trackTourConfirmation('/samana/catamaran');
		expect(track).not.toHaveBeenCalled();
		trackTourConfirmation('/isla-saona/catamaran');
		trackTourConfirmation('/isla-saona/catamaran');
		expect(track).toHaveBeenCalledExactlyOnceWith('Saona reserva confirmada', { tour: 'catamaran' });
	});

	it('omite el evento cuando el almacenamiento no está disponible', () => {
		vi.stubGlobal('sessionStorage', { getItem: () => { throw new Error('Bloqueado'); } });
		expect(() => trackTourConfirmation('/isla-saona/catamaran')).not.toThrow();
		expect(track).not.toHaveBeenCalled();
	});
});

describe('confirmación de Santo Domingo', () => {
	it('separa destinos, ignora las guías y registra la vuelta una sola vez', () => {
		const state = new Map([['canoa:santo:checkout', 'vip'], ['canoa:saona:checkout', 'privada']]);
		vi.stubGlobal('sessionStorage', { getItem: state.get.bind(state), removeItem: state.delete.bind(state) });
		for (const path of ['/santo-domingo/clasica', '/santo-domingo/que-ver-en-la-zona-colonial', '/santo-domingo/vip?email=privado', '/isla-saona/vip']) {
			trackTourConfirmation(path);
		}
		expect(track).not.toHaveBeenCalled();
		trackTourConfirmation('/santo-domingo/vip');
		trackTourConfirmation('/santo-domingo/vip');
		expect(track).toHaveBeenCalledExactlyOnceWith('Santo Domingo reserva confirmada', { tour: 'vip' });
		expect(state.get('canoa:saona:checkout')).toBe('privada');
	});
});

it.each([
	['samana', 'samana', '3-maravillas', 'Samaná'],
	['fiesta', 'fiesta-punta-cana', 'party-boat', 'Fiesta'],
	['catalina', 'isla-catalina', 'snorkel', 'Catalina'],
	['aventura', 'aventura-punta-cana', 'buggies', 'Aventura'],
])('atribuye una sola confirmación en %s', (key, destination, tour, label) => {
	const state = new Map([[`canoa:${key}:checkout`, tour]]);
	vi.stubGlobal('sessionStorage', { getItem: state.get.bind(state), removeItem: state.delete.bind(state) });
	const path = `/${destination}/${tour}`;
	trackTourConfirmation(path);
	trackTourConfirmation(path);
	expect(track).toHaveBeenCalledExactlyOnceWith(`${label} reserva confirmada`, { tour });
});
