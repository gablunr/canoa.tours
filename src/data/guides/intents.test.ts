import { describe, expect, it } from 'vitest';
import { guideIntentFor, guideSearchKey, intentFromHash, matchesGuide } from './intents';

describe('directorio de guías', () => {
	it('respeta la elección del editor y clasifica artículos anteriores', () => {
		expect(guideIntentFor('que-llevar-a-isla-saona')).toBe('preparar');
		expect(guideIntentFor('que-llevar-a-isla-saona', 'comparar')).toBe('comparar');
		expect(guideIntentFor('como-es-un-dia-en-samana', 'otro')).toBe('descubrir');
		expect(guideIntentFor('cuantas-excursiones-hacer-en-punta-cana')).toBe('planificar');
	});
	it('busca todas las palabras en cualquier orden, con o sin tildes', () => {
		const key = guideSearchKey('Cómo es un día en Samaná desde Punta Cana');
		expect(matchesGuide(key, ' SAMANA   día')).toBe(true);
		expect(matchesGuide(key, 'Samaná buceo')).toBe(false);
		expect(matchesGuide(key, '')).toBe(true);
	});
	it('conserva enlaces anteriores y reconoce los filtros nuevos', () => {
		expect(intentFromHash('#planear-el-viaje')).toBe('planificar');
		expect(intentFromHash('#elegir')).toBe('comparar');
		expect(intentFromHash('#preparar')).toBe('preparar');
		expect(intentFromHash('#isla-saona')).toBeUndefined();
	});
});
