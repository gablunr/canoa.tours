import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendAlert } from './delivery';

const mail = vi.hoisted(() => vi.fn());
vi.mock('resend', () => ({ Resend: class { emails = { send: mail }; } }));

afterEach(() => {
	vi.clearAllMocks();
	vi.unstubAllGlobals();
});

describe('Envío privado de incidencias', () => {
	it('envía solo al destino configurado y usa una clave idempotente por categoría', async () => {
		mail.mockResolvedValue({ error: null });
		await sendAlert('webhook', { from: 'equipo@example.test', key: 'secret', to: 'avisos@example.test' });
		expect(mail).toHaveBeenCalledWith(
			expect.objectContaining({ to: 'avisos@example.test', text: expect.stringContaining('/manage/analytics?tab=incidents') }),
			{ idempotencyKey: expect.stringMatching(/^incidents-webhook-\d+$/) },
		);
		expect(JSON.stringify(mail.mock.calls)).not.toContain('secret');
	});
});
