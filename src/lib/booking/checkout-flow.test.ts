import type { APIContext } from 'astro';
import Stripe from 'stripe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bookings } from '../../actions/bookings';
import { POST } from '../../pages/api/stripe/webhook';
import { diagnostics } from '../analytics/ingest';

const service = vi.hoisted(() => ({
	enabled: true,
	rpc: vi.fn(),
	from: vi.fn(),
	checkout: vi.fn(),
	intent: vi.fn(),
	refund: vi.fn(),
	listRefunds: vi.fn(),
	link: vi.fn(),
	send: vi.fn(),
}));

vi.mock('astro:actions', () => ({
	ActionError: class extends Error {
		constructor(options: { code: string; message: string }) {
			super(options.message);
			Object.assign(this, options);
		}
	},
	defineAction: ({ input, handler }: { input: { parse(value: unknown): unknown }; handler: (data: unknown, ctx: unknown) => unknown }) => ({
		orThrow(value: unknown) {
			return handler(input.parse(value), this);
		},
	}),
}));
vi.mock('astro:env/server', () => ({
	STRIPE_WEBHOOK_SECRET: 'test-only',
	TICKET_SIGNING_SECRET: 'test-only',
	get CANOA_ANALYTICS_ENABLED() {
		return service.enabled;
	},
}));
vi.mock('../supabase/admin', () => ({ supabaseAdmin: { rpc: service.rpc, from: service.from } }));
vi.mock('../stripe', async () => ({
	stripe: {
		webhooks: (await import('stripe')).default.webhooks,
		checkout: { sessions: { create: service.checkout } },
		paymentIntents: { retrieve: service.intent },
		refunds: { create: service.refund, list: service.listRefunds },
	},
}));
vi.mock('../email/booking-emails', () => ({ sendBookingEmail: service.send }));
const fares = vi.hoisted<Record<string, { adult: number; child: number | null; deposit: number; pickup: number; minAge?: number }>>(() => ({
	'fiesta/party-boat': { adult: 54, child: null, deposit: 24, pickup: 5 },
	'fiesta/imagine-cave': { adult: 40, child: null, deposit: 5, pickup: 10, minAge: 18 },
	'isla-saona/vip-4-playas': { adult: 79, child: 59, deposit: 20, pickup: 15 },
	'isla-saona/first-class': { adult: 99, child: 69, deposit: 25, pickup: 15 },
}));
vi.mock('./catalog', () => ({
	loadBookableProduct: async (key: string) => ({
		product: {
			key,
			id: 'product',
			currency: 'USD',
			pricing_mode: 'per_person',
			deposit_type: 'fixed',
			deposit_value: fares[key]?.deposit ?? 20,
			min_age: fares[key]?.minAge ?? null,
			max_group_size: 15,
		},
		name: 'Santo Domingo Clásica',
		tourPath: '/santo-domingo/clasica',
		prices: fares[key] ? { adult: fares[key].adult, child: fares[key].child } : { adult: 85, child: 45 },
		schedule: { id: 'schedule' },
		pickupZones: [{ slug: 'bavaro', id: 'pickup', name: 'Bávaro', fee: fares[key]?.pickup ?? 10 }],
	}),
}));

const context = {
	locals: { analyticsAudience: 'visitor' },
	url: new URL('https://example.test/'),
	clientAddress: '192.0.2.1',
	cookies: { get: () => ({ value: 'browser' }) },
};

const selection = {
	productKey: 'santo-domingo/clasica',
	tourDate: '2030-01-03',
	adults: 2,
	children: 1,
	infants: 1,
	insurance: true,
	zoneSlug: 'bavaro',
	hotelName: 'Hotel de prueba',
	email: 'persona@example.test',
	phone: '+1 202 555 0100',
	country: 'es',
	leadName: 'Persona de prueba',
	acceptTerms: true as const,
};

const customer = {
	id: 'customer',
	email: selection.email,
	full_name: selection.leadName,
	phone: selection.phone,
	country: 'ES',
	stripe_customer_id: 'cus_test',
};

function query(data: unknown = null) {
	return {
		data,
		select: vi.fn().mockReturnThis(),
		eq: vi.fn().mockReturnThis(),
		gt: vi.fn().mockReturnThis(),
		not: vi.fn().mockReturnThis(),
		is: vi.fn().mockReturnThis(),
		limit: vi.fn().mockReturnThis(),
		order: vi.fn().mockReturnThis(),
		update: vi.fn().mockReturnThis(),
		insert: vi.fn().mockReturnThis(),
		maybeSingle: vi.fn().mockReturnThis(),
	};
}

function webhook(session: object, type = 'checkout.session.completed', signed = true) {
	const url = new URL('/api/stripe/webhook', context.url);
	const body = JSON.stringify({ id: 'evt_test', type, data: { object: session } });
	const headers = new Headers();
	if (signed) headers.set('stripe-signature', Stripe.webhooks.generateTestHeaderString({ payload: body, secret: 'test-only' }));
	const request = new Request(url, { method: 'POST', headers, body });
	return POST({ request, url } as APIContext);
}

describe('Reserva y confirmación de pago', () => {
	const booking = { id: 'booking', customer_id: 'customer', status: 'pending_payment' };
	const tables = {
		customers: query(customer),
		bookings: query(booking),
		booking_events: query([]),
		booking_email_claims: query(),
		payments: query({ provider_ref: 'pi_test', amount: 74.97, currency: 'USD' }),
	};
	const session = {
		id: 'cs_test',
		metadata: { booking_id: booking.id, kind: 'deposit' },
		payment_status: 'paid',
		payment_intent: 'pi_test',
		amount_total: 7497,
		currency: 'usd',
	};

	beforeEach(() => {
		vi.stubEnv('DEV', false);
		vi.stubEnv('SITE', context.url.href);
		service.enabled = true;
		diagnostics.failures = 0;
		booking.status = 'pending_payment';
		service.from.mockImplementation((table: keyof typeof tables) => tables[table]);
		service.checkout.mockResolvedValue({ id: session.id, client_secret: 'test-session' });
		service.intent.mockResolvedValue({ payment_method: 'pm_test', customer: customer.stripe_customer_id });
		service.link.mockResolvedValue({ error: null });
		service.rpc.mockImplementation((name: string) => {
			if (name === 'create_booking') return { data: [{ id: booking.id, code: 'TEST' }] };
			if (name === 'analytics_mark_test') return { error: null };
			if (name === 'analytics_link') return { abortSignal: service.link };
			if (name === 'confirm_booking') {
				if (booking.status === 'confirmed') return { data: false };
				booking.status = 'confirmed';
				return { data: true };
			}
			if (name === 'record_payment' || name === 'cancel_booking') return {};
			throw new Error(name);
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.clearAllMocks();
		vi.unstubAllEnvs();
	});

	it.each([
		['fiesta/party-boat', 177, 72, 15],
		['isla-saona/vip-4-playas', 262, 60, 45],
		['isla-saona/first-class', 312, 75, 45],
	] as const)('cotiza y cobra dos adultos, un niño y un bebé sin cargo en %s', async (productKey, total, deposit, pickup) => {
		const input = { ...selection, productKey, insurance: false };
		const quote = await bookings.quote.orThrow.call(context, input);
		expect(quote).toMatchObject({ total, depositAmount: deposit, pickupTotal: pickup });
		tables.bookings.not.mockResolvedValueOnce({ data: [] });
		const checkout = await bookings.create.orThrow.call(context, input);
		expect(checkout.amount).toBe(deposit);
		expect(service.rpc).toHaveBeenCalledWith('create_booking', {
			p_booking: expect.objectContaining({ total, adults: 2, infants: 1, children: 1, deposit_amount: deposit, pickup_total: pickup }),
		});
		expect(service.checkout.mock.calls[0][0].line_items[0].price_data.unit_amount).toBe(deposit * 100);
	});

	it.each([[1, 0], [0, 1]])('rechaza menores en una discoteca con %i niños y %i bebés', async (children, infants) => {
		const input = { ...selection, productKey: 'fiesta/imagine-cave', children, infants };
		await expect(bookings.quote.orThrow.call(context, input)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
		await expect(bookings.create.orThrow.call(context, input)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
		expect(service.checkout).not.toHaveBeenCalled();
	});

	it.each([
		['deposit', 74.97],
		['full', 299.97],
	] as const)('mantiene la cotización hasta la confirmación de Stripe (%s)', async (paymentOption, amount) => {
		const input = { ...selection, paymentOption };
		const quote = await bookings.quote.orThrow.call(context, input);
		expect(quote).toMatchObject({ subtotal: 255, pickupTotal: 30, insuranceTotal: 14.97, total: 299.97, depositAmount: amount });
		tables.bookings.not.mockResolvedValueOnce({ data: [] });
		const checkout = await bookings.create.orThrow.call(context, input);
		expect(checkout).toEqual({ code: 'TEST', clientSecret: 'test-session', amount, currency: 'USD' });
		expect(service.rpc).toHaveBeenCalledWith('create_booking', {
			p_booking: expect.objectContaining({ total: quote.total, deposit_amount: amount, infants: 1, children: 1, pickup_zone_id: 'pickup' }),
		});
		const [options, request] = service.checkout.mock.calls[0];
		expect(request.idempotencyKey).toBe('checkout_deposit_booking');
		expect(options.payment_intent_data.setup_future_usage).toBe(paymentOption === 'deposit' ? 'off_session' : undefined);
		const price = options.line_items[0].price_data;
		expect(price).toMatchObject({ currency: 'usd', unit_amount: Math.round(amount * 100) });
		expect(tables.bookings.update).toHaveBeenCalledWith({ stripe_checkout_session_id: session.id });
		const event = { ...session, metadata: options.metadata, amount_total: price.unit_amount };
		expect((await webhook(event)).status).toBe(200);
		expect(service.rpc).toHaveBeenCalledWith('record_payment', expect.objectContaining({
			p_provider_ref: session.payment_intent, p_amount: amount, p_currency: 'USD', p_status: 'succeeded', p_booking_id: booking.id,
		}));
		expect((await webhook(event)).status).toBe(200);
		expect(service.rpc.mock.calls.filter(([name]) => name === 'confirm_booking')).toHaveLength(1);
		expect(service.send).toHaveBeenCalledExactlyOnceWith('confirmed', booking.id, { origin: context.url.origin });
	});

	it.each(['deposit', 'full'] as const)('atribuye una sola vez sin enviar la sesión analítica a Stripe (%s)', async (paymentOption) => {
		tables.bookings.not.mockResolvedValueOnce({ data: [] });
		const analyticsSession = crypto.randomUUID();
		const utm = { source: 'google', medium: 'organic', campaign: 'excursiones' };
		const checkout = await bookings.create.orThrow.call(context, { ...selection, analyticsSession, utm, paymentOption });
		expect(service.rpc).toHaveBeenCalledWith('create_booking', { p_booking: expect.objectContaining({ utm }) });
		expect(service.rpc).toHaveBeenCalledWith('analytics_link', {
			p_session: analyticsSession, p_booking: booking.id, p_tour: '/santo-domingo/clasica',
		});
		expect(service.link).toHaveBeenCalledWith(expect.any(AbortSignal));
		expect(JSON.stringify(service.checkout.mock.calls)).not.toContain(analyticsSession);
		const event = { ...session, amount_total: Math.round(checkout.amount * 100) };
		expect((await webhook({ ...event, payment_status: 'unpaid' })).status).toBe(200);
		expect(service.send).not.toHaveBeenCalled();
		for (let i = 0; i < 2; i++) expect((await webhook(event, 'checkout.session.async_payment_succeeded')).status).toBe(200);
		expect(service.link).toHaveBeenCalledTimes(1);
		expect(service.send).toHaveBeenCalledExactlyOnceWith('confirmed', booking.id, { origin: context.url.origin });
		expect(diagnostics.failures).toBe(0);
	});

	it.each([true, false])('usa el modo verificado de Stripe para clasificar la reserva (livemode %s)', async (livemode) => {
		tables.bookings.not.mockResolvedValueOnce({ data: [] });
		service.checkout.mockResolvedValueOnce({ id: session.id, client_secret: 'test-session', livemode });
		await bookings.create.orThrow.call(context, selection);
		const calls = service.rpc.mock.calls.filter(([name]) => name === 'analytics_mark_test');
		expect(calls).toEqual(livemode ? [] : [['analytics_mark_test', { p_booking: booking.id, p_test: true }]]);
	});

	it.each([undefined, 'invalida'])('ignora las campañas sin sesión válida (%s) y permite reservar', async (analyticsSession) => {
		tables.bookings.not.mockResolvedValueOnce({ data: [] });
		await bookings.create.orThrow.call(context, { ...selection, analyticsSession, utm: { source: 'google' } });
		expect(service.rpc).toHaveBeenCalledWith('create_booking', { p_booking: expect.objectContaining({ utm: null }) });
		expect(service.link).not.toHaveBeenCalled();
		expect((await webhook(session)).status).toBe(200);
		expect(booking.status).toBe('confirmed');
	});

	it.each(['internal', 'unknown'])('confirma el pago sin atribución para tráfico %s', async (analyticsAudience) => {
		tables.bookings.not.mockResolvedValueOnce({ data: [] });
		const actor = { ...context, locals: { analyticsAudience } };
		await bookings.create.orThrow.call(actor, { ...selection, analyticsSession: crypto.randomUUID(), utm: { source: 'google' } });
		expect(service.rpc).toHaveBeenCalledWith('create_booking', { p_booking: expect.objectContaining({ utm: null }) });
		expect(service.link).not.toHaveBeenCalled();
		expect((await webhook(session)).status).toBe(200);
		expect(booking.status).toBe('confirmed');
	});

	it('respeta la pausa del servidor aunque el navegador conserve una sesión anterior', async () => {
		service.enabled = false;
		tables.bookings.not.mockResolvedValueOnce({ data: [] });
		await bookings.create.orThrow.call(context, { ...selection, analyticsSession: crypto.randomUUID(), utm: { source: 'google' } });
		expect(service.rpc).toHaveBeenCalledWith('create_booking', { p_booking: expect.objectContaining({ utm: null }) });
		expect(service.link).not.toHaveBeenCalled();
		expect((await webhook(session)).status).toBe(200);
		expect(booking.status).toBe('confirmed');
	});

	it.each(['denegado', 'sin conexión', 'timeout'])('confirma el pago aunque falle la atribución (%s)', async (failure) => {
		tables.bookings.not.mockResolvedValueOnce({ data: [] });
		if (failure === 'denegado') service.link.mockResolvedValueOnce({ error: { message: 'analytics_unmatched_booking' } });
		else service.link.mockRejectedValueOnce(failure === 'timeout' ? new DOMException('timeout', 'TimeoutError') : new Error('offline'));
		const checkout = await bookings.create.orThrow.call(context, { ...selection, analyticsSession: crypto.randomUUID() });
		expect(checkout.clientSecret).toBe('test-session');
		expect(diagnostics.failures).toBe(1);
		expect((await webhook(session)).status).toBe(200);
		expect(service.send).toHaveBeenCalledExactlyOnceWith('confirmed', booking.id, { origin: context.url.origin });
		expect(booking.status).toBe('confirmed');
	});

	it('procesa confirmaciones solapadas con el mismo identificador de Stripe sin duplicar el correo', async () => {
		tables.bookings.maybeSingle.mockReturnValueOnce({ data: { ...booking } }).mockReturnValueOnce({ data: { ...booking } });
		const responses = await Promise.all([webhook(session), webhook(session, 'checkout.session.async_payment_succeeded')]);
		expect(responses.map((response) => response.status)).toEqual([200, 200]);
		const payments = service.rpc.mock.calls.filter(([name]) => name === 'record_payment');
		expect(payments).toHaveLength(2);
		for (const [, params] of payments) expect(params).toMatchObject({ p_provider_ref: session.payment_intent, p_booking_id: booking.id });
		expect(service.send).toHaveBeenCalledExactlyOnceWith('confirmed', booking.id, { origin: context.url.origin });
		expect(service.link).not.toHaveBeenCalled();
	});

	it.each(['checkout.session.expired', 'checkout.session.async_payment_failed'])('caduca solo los intentos pendientes (%s)', async (type) => {
		expect((await webhook({ ...session, payment_status: 'unpaid' }, type)).status).toBe(200);
		expect(tables.bookings.update).toHaveBeenCalledWith({ status: 'expired' });
		expect(tables.bookings.eq).toHaveBeenCalledWith('status', 'pending_payment');
		expect(service.rpc).not.toHaveBeenCalled();
		expect(service.send).not.toHaveBeenCalled();
	});

	it.each([2500, 7497])('registra una sola devolución ante una notificación repetida (%i céntimos)', async (amount) => {
		tables.payments.maybeSingle.mockReturnValueOnce({ data: null });
		service.intent.mockResolvedValue({ metadata: session.metadata });
		service.listRefunds.mockResolvedValue({ data: [{ id: 're_test', status: 'succeeded', amount, currency: 'usd' }] });
		for (let i = 0; i < 2; i++) {
			expect((await webhook({ id: 'ch_test', payment_intent: session.payment_intent }, 'charge.refunded')).status).toBe(200);
		}
		expect(service.rpc).toHaveBeenCalledExactlyOnceWith('record_payment', expect.objectContaining({
			p_provider_ref: 're_test', p_kind: 'refund', p_booking_id: booking.id, p_status: 'succeeded', p_amount: amount / 100,
		}));
	});

	it('rechaza una zona sin cobertura antes de crear la reserva', async () => {
		const input = { ...selection, zoneSlug: 'sin-servicio' };
		await expect(bookings.create.orThrow.call(context, input)).rejects.toMatchObject({ code: 'BAD_REQUEST' });
		expect(service.rpc).not.toHaveBeenCalled();
		expect(service.checkout).not.toHaveBeenCalled();
	});

	it('no inicia un cobro cuando no quedan plazas al reservar', async () => {
		tables.bookings.not.mockResolvedValueOnce({ data: [] });
		service.rpc.mockResolvedValueOnce({ error: { message: 'not_enough_seats' } });
		await expect(bookings.create.orThrow.call(context, selection)).rejects.toMatchObject({ code: 'CONFLICT' });
		expect(service.checkout).not.toHaveBeenCalled();
		expect(tables.booking_events.insert).not.toHaveBeenCalled();
	});

	it('permite reintentar un webhook cuando el registro del pago falla', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		service.rpc.mockResolvedValueOnce({ error: { message: 'offline' } });
		expect((await webhook(session)).status).toBe(500);
		expect(service.send).not.toHaveBeenCalled();
		expect(booking.status).toBe('pending_payment');
		expect((await webhook(session)).status).toBe(200);
		expect(service.send).toHaveBeenCalledExactlyOnceWith('confirmed', booking.id, { origin: context.url.origin });
	});

	it('libera la reserva pendiente si Stripe no crea la sesión', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		tables.bookings.not.mockResolvedValueOnce({ data: [] });
		service.checkout.mockRejectedValueOnce(new Error('offline'));
		await expect(bookings.create.orThrow.call(context, selection)).rejects.toMatchObject({ code: 'INTERNAL_SERVER_ERROR' });
		expect(tables.bookings.update).toHaveBeenCalledWith({ status: 'expired' });
		expect(tables.bookings.eq).toHaveBeenCalledWith('status', 'pending_payment');
		expect(tables.booking_events.insert).not.toHaveBeenCalled();
	});

	it('rechaza eventos sin firma e ignora pagos pendientes', async () => {
		expect((await webhook(session, 'checkout.session.completed', false)).status).toBe(400);
		expect((await webhook({ ...session, payment_status: 'unpaid' })).status).toBe(200);
		expect(service.from).not.toHaveBeenCalled();
		expect(service.rpc).not.toHaveBeenCalled();
	});

	it('reembolsa y cancela si se agotan las plazas durante el pago', async () => {
		service.rpc.mockResolvedValueOnce({}).mockResolvedValueOnce({ error: { message: 'not_enough_seats' } });
		service.refund.mockResolvedValueOnce({ id: 're_test', status: 'succeeded', amount: 7497, currency: 'usd' });
		expect((await webhook(session, 'checkout.session.async_payment_succeeded')).status).toBe(200);
		expect(service.refund).toHaveBeenCalledWith(
			expect.objectContaining({ payment_intent: 'pi_test', amount: 7497 }),
			{ idempotencyKey: 'refund_pi_test_7497' },
		);
		expect(service.rpc).toHaveBeenCalledWith('record_payment', expect.objectContaining({ p_kind: 'refund', p_amount: 74.97 }));
		expect(service.rpc).toHaveBeenCalledWith('cancel_booking', { p_booking_id: booking.id, p_reason: 'not_enough_seats' });
		expect(service.send).toHaveBeenCalledExactlyOnceWith('no_seats_refunded', booking.id, { origin: context.url.origin, refundAmount: 74.97 });
	});
});
