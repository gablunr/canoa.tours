import { describe, expect, it } from 'vitest';
import { countryOptions } from './countries';
import { dialCodes } from '../../data/site/dial-codes';

describe('Países y prefijos para reservas', () => {
	it('conserva los países disponibles en español al usar los códigos precalculados', () => {
		const names = new Intl.DisplayNames(['es'], { type: 'region', fallback: 'none' });
		const excluded = new Set(['EU', 'EZ', 'UN', 'QO', 'XA', 'XB', 'ZZ']);
		const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
		const previous = [...alphabet]
			.flatMap((first) => [...alphabet].map((second) => first + second))
			.filter((code) => !excluded.has(code))
			.map((value) => ({ value, label: names.of(value) }))
			.filter((option) => option.label && option.label !== option.value)
			.sort((a, b) => a.label!.localeCompare(b.label!, 'es'));
		expect(countryOptions).toEqual(previous);
	});

	it('dispone de un prefijo numérico para cada opción', () => {
		for (const { value } of countryOptions) expect(dialCodes[value]).toMatch(/^\d+$/);
	});
});
