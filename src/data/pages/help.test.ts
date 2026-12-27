import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { bookingPolicy, cancellationNoticeLabel, savedCardNotice, termsVersion } from '../booking/booking-policy';
import { fillContentTokens, unknownContentTokens } from '../guides/content-tokens';
import { hasNotice } from '../../lib/booking/self-service';
import { questionsFromMarkdown } from './help';

vi.mock('astro:content', () => ({ getEntry: vi.fn() }));

const documentText = (path: string) => readFileSync(new URL(`../../content/${path}.md`, import.meta.url), 'utf8');

describe('Ayuda y condiciones de reserva', () => {
	it('usa para nuevas reservas la fecha de la versión publicada', () => {
		const terms = documentText('legal/terminos-y-condiciones');
		expect(terms.match(/^updatedAt: (.+)$/m)?.[1]).toBe(termsVersion);
		expect(savedCardNotice).toContain(cancellationNoticeLabel);
		expect(fillContentTokens(terms)).toContain(cancellationNoticeLabel);
	});

	it('cuenta el plazo hasta el inicio del tour en horario dominicano', () => {
		const deadline = Date.parse('2026-12-30T09:30:00-04:00') - bookingPolicy.cancellationNoticeHours * 3600000;
		expect(hasNotice('2026-12-30', '09:30', new Date(deadline))).toBe(true);
		expect(hasNotice('2026-12-30', '09:30', new Date(deadline + 1))).toBe(false);
	});

	it('genera respuestas para buscadores sin enlaces ni etiquetas sin resolver', () => {
		const faqs = questionsFromMarkdown(documentText('help/preguntas-frecuentes'));
		expect(faqs.length).toBeGreaterThan(0);
		expect(new Set(faqs.map(({ question }) => question)).size).toBe(faqs.length);
		for (const { answer } of faqs) {
			expect(answer.length).toBeGreaterThan(0);
			expect(answer).not.toMatch(/\]\(|\{\{|^#/);
		}
	});

	it.each(['help/cancelaciones', 'help/como-reservar', 'help/contacto', 'help/preguntas-frecuentes', 'help/zonas-de-recogida', 'legal/aviso-de-privacidad', 'legal/terminos-y-condiciones'])('usa marcadores conocidos en %s', (path) => {
		expect(unknownContentTokens(documentText(path))).toEqual([]);
	});
});
