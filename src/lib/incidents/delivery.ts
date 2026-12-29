import { Resend } from 'resend';
import { categories, type ServerCategory } from './categories';

export async function sendAlert(category: ServerCategory, config: { key: string; from: string; to: string }) {
	const service = new Resend(config.key);
	const subject = `Canoa Tours | ${categories[category]}`;
	const { error } = await service.emails.send({
		from: config.from, to: config.to, subject,
		text: `Se ha detectado una incidencia en producción.\n\n${categories[category]}\n\nRevisar en https://canoa.tours/manage/analytics?tab=incidents`,
	}, { idempotencyKey: `incidents-${category}-${Math.floor(Date.now() / 1800000)}` });
	if (error) throw new Error('incident_mail_failed');
}
