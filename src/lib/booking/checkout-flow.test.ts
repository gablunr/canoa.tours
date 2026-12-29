import type { APIContext } from 'astro';
import Stripe from 'stripe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bookings } from '../../actions/bookings';
import { POST } from '../../pages/api/stripe/webhook';

const service = vi.hoisted(() => ({
	rpc: vi.fn(),
	from: vi.fn(),
	checkout: vi.fn(),
	intent: vi.fn(),
	refund: vi.fn(),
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
vi.mock('astro:env/server', () => ({ STRIPE_WEBHOOK_SECRET: 'test-only', TICKET_SIGNING_SECRET: 'test-only' }));
vi.mock('../supabase/admin', () => ({ supabaseAdmin: { rpc: service.rpc, from: service.from } }));
vi.mock('../stripe', async () => ({
	stripe: {
		webhooks: (await import('stripe')).default.webhooks,
		checkout: { sessions: { create: service.checkout } },
		paymentIntents: { retrieve: service.intent },
		refunds: { create: service.refund },
	},
}));
vi.mock('../email/booking-emails', () => ({ sendBookingEmail: service.send }));
vi.mock('./catalog', () => ({
	loadBookableProduct: async (key: string) => ({
		product: {
			key,
			id: 'product',
			currency: 'USD',
			pricing_mode: 'per_person',
			deposit_type: 'fixed',
			deposit_value: 20,
			max_group_size: 15,
		},
		name: 'Santo Domingo Clásica',
		prices: { adult: 85, child: 45 },
		schedule: { id: 'schedule' },
		pickupZones: [{ slug: 'bavaro', id: 'pickup', name: 'Bávaro', fee: 10 }],
	}),
}));

const context = {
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
		booking.status = 'pending_payment';
		service.from.mockImplementation((table: keyof typeof tables) => tables[table]);
		service.checkout.mockResolvedValue({ id: session.id, client_secret: 'test-session' });
		service.intent.mockResolvedValue({ payment_method: 'pm_test', customer: customer.stripe_customer_id });
		service.rpc.mockImplementation(async (name: string) => {
			if (name === 'create_booking') return { data: [{ id: booking.id, code: 'TEST' }] };
			if (name === 'confirm_booking') {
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
