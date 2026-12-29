import Stripe from 'stripe';
import { sendBookingEmail } from '../email/booking-emails';
import { stripe } from '../stripe';
import { supabaseAdmin } from '../supabase/admin';
import { loadBookingDetails, type BookingDetails } from './booking-details';
import { toCents } from './pricing';
import { ticketUrl } from './tokens';

type PaymentKind = 'deposit' | 'balance' | 'no_show_charge' | 'refund';
type PaymentStatus = 'pending' | 'succeeded' | 'failed';

const checkoutSessionLifetimeSeconds = 31 * 60;

const alwaysRequireCardAuthentication = { card: { request_three_d_secure: 'any' as const } };

export async function recordPayment(input: {
	bookingId: string;
	providerRef: string;
	kind: PaymentKind;
	status: PaymentStatus;
	amount: number;
	currency: string;
}): Promise<void> {
	const { error } = await supabaseAdmin.rpc('record_payment', {
		p_booking_id: input.bookingId,
		p_provider: 'stripe',
		p_provider_ref: input.providerRef,
		p_kind: input.kind,
		p_status: input.status,
		p_amount: input.amount,
		p_currency: input.currency.toUpperCase(),
	});
	if (error) throw error;
}

export function refundPaymentStatus(refundStatus: string | null): PaymentStatus {
	if (refundStatus === 'succeeded') return 'succeeded';
	if (refundStatus === 'failed' || refundStatus === 'canceled') return 'failed';
	return 'pending';
}

export async function ensureStripeCustomer(customer: {
	id: string;
	email: string;
	name: string;
	stripeCustomerId: string | null;
}): Promise<string> {
	if (customer.stripeCustomerId) return customer.stripeCustomerId;

	const stripeCustomer = await stripe.customers.create(
		{ email: customer.email, name: customer.name, metadata: { customer_id: customer.id } },
		{ idempotencyKey: `customer_${customer.id}` },
	);

	const { error } = await supabaseAdmin
		.from('customers')
		.update({ stripe_customer_id: stripeCustomer.id })
		.eq('id', customer.id)
		.is('stripe_customer_id', null);
	if (error) throw error;

	return stripeCustomer.id;
}

export async function createCheckoutSession(input: {
	bookingId: string;
	bookingCode: string;
	productName: string;
	amount: number;
	currency: string;
	payInFull: boolean;
	customer: { id: string; email: string; name: string; stripeCustomerId: string | null };
	origin: string;
	browserKey: string;
}): Promise<{ id: string; clientSecret: string }> {
	const stripeCustomerId = await ensureStripeCustomer(input.customer);
	const metadata = { booking_id: input.bookingId, booking_code: input.bookingCode, kind: 'deposit', browser_key: input.browserKey };
	const paymentDescription = input.payInFull
		? `Reserva ${input.bookingCode}. Pago completo de la excursión.`
		: `Reserva ${input.bookingCode}. Anticipo de la excursión.`;

	const session = await stripe.checkout.sessions.create(
		{
			mode: 'payment',
			ui_mode: 'elements',
			customer: stripeCustomerId,
			client_reference_id: input.bookingId,
			line_items: [
				{
					quantity: 1,
					price_data: {
						currency: input.currency.toLowerCase(),
						unit_amount: toCents(input.amount),
						product_data: { name: input.productName, description: paymentDescription },
					},
				},
			],
			payment_intent_data: {
				...(input.payInFull ? {} : { setup_future_usage: 'off_session' as const }),
				description: `Reserva ${input.bookingCode}`,
				metadata,
			},
			payment_method_options: alwaysRequireCardAuthentication,
			metadata,
			expires_at: Math.floor(Date.now() / 1000) + checkoutSessionLifetimeSeconds,
			return_url: `${input.origin}/booking/confirmed?session_id={CHECKOUT_SESSION_ID}`,
		},
		{ idempotencyKey: `checkout_deposit_${input.bookingId}` },
	);

	if (session.livemode === false) {
		const result = await supabaseAdmin.rpc('analytics_mark_test', { p_booking: input.bookingId, p_test: true });
		if (result.error) throw result.error;
	}
	if (!session.client_secret) throw new Error('checkout_client_secret_missing');

	const { error } = await supabaseAdmin.from('bookings').update({ stripe_checkout_session_id: session.id }).eq('id', input.bookingId);
	if (error) throw error;

	return { id: session.id, clientSecret: session.client_secret };
}

export async function closeUnpaidCheckoutSession(sessionId: string, browserKey: string): Promise<boolean> {
	const session = await stripe.checkout.sessions.retrieve(sessionId);
	if (session.metadata?.browser_key !== browserKey) return false;
	if (session.status === 'complete') return false;
	if (session.status === 'expired') return true;

	try {
		await stripe.checkout.sessions.expire(sessionId);
		return true;
	} catch (error) {
		console.error('checkout_session_not_expired', { sessionId, error });
		return false;
	}
}

export async function refundDeposit(
	bookingId: string,
	amount: number,
	reason: string,
): Promise<{ refundId: string; amount: number } | null> {
	if (amount <= 0) return null;

	const { data: deposit, error } = await supabaseAdmin
		.from('payments')
		.select('provider_ref, amount, currency')
		.eq('booking_id', bookingId)
		.eq('provider', 'stripe')
		.eq('kind', 'deposit')
		.eq('status', 'succeeded')
		.not('provider_ref', 'is', null)
		.order('created_at', { ascending: false })
		.limit(1)
		.maybeSingle();

	if (error) throw error;
	if (!deposit?.provider_ref) return null;

	const refundCents = Math.min(toCents(amount), toCents(Number(deposit.amount)));
	const refund = await stripe.refunds.create(
		{ payment_intent: deposit.provider_ref, amount: refundCents, metadata: { booking_id: bookingId, reason } },
		{ idempotencyKey: `refund_${deposit.provider_ref}_${refundCents}` },
	);

	await recordPayment({
		bookingId,
		providerRef: refund.id,
		kind: 'refund',
		status: refundPaymentStatus(refund.status),
		amount: refund.amount / 100,
		currency: refund.currency,
	});

	return { refundId: refund.id, amount: refund.amount / 100 };
}

export async function refundDepositSafely(bookingId: string, amount: number, reason: string) {
	try {
		return await refundDeposit(bookingId, amount, reason);
	} catch (error) {
		console.error('deposit_refund_failed', { bookingId, amount, error });
		return null;
	}
}

async function createBalancePaymentLink(details: BookingDetails, origin: string, amount: number): Promise<string> {
	const metadata = { booking_id: details.id, booking_code: details.code, kind: 'no_show_charge' };
	const bookingTicketUrl = ticketUrl(origin, details.code);
	const amountCents = toCents(amount);

	const session = await stripe.checkout.sessions.create(
		{
			mode: 'payment',
			...(details.stripeCustomerId ? { customer: details.stripeCustomerId } : { customer_email: details.customerEmail }),
			client_reference_id: details.id,
			line_items: [
				{
					quantity: 1,
					price_data: {
						currency: details.currency.toLowerCase(),
						unit_amount: amountCents,
						product_data: { name: details.productName, description: `Saldo pendiente de la reserva ${details.code}` },
					},
				},
			],
			payment_intent_data: { description: `Saldo pendiente de la reserva ${details.code}`, metadata },
			payment_method_options: alwaysRequireCardAuthentication,
			metadata,
			success_url: bookingTicketUrl,
			cancel_url: bookingTicketUrl,
			locale: 'es',
		},
		{ idempotencyKey: `no_show_link_${details.id}_${amountCents}` },
	);

	if (!session.url) throw new Error('checkout_url_missing');
	return session.url;
}

async function recordBookingEvent(bookingId: string, type: string, data: Record<string, string | number | null>) {
	const { error } = await supabaseAdmin.from('booking_events').insert({ booking_id: bookingId, type, data });
	if (error) console.error('booking_event_not_recorded', { bookingId, type, error });
}

async function sendBalancePaymentLink(details: BookingDetails, origin: string, amount: number) {
	const paymentUrl = await createBalancePaymentLink(details, origin, amount);
	await sendBookingEmail('balance_payment_link', details.id, { origin, paymentUrl, chargedAmount: amount });
	await recordBookingEvent(details.id, 'no_show_payment_link_sent', { amount });
	return { status: 'payment_link_sent' as const };
}

async function balanceAlreadyCollected(bookingId: string): Promise<number> {
	const { data, error } = await supabaseAdmin
		.from('payments')
		.select('amount')
		.eq('booking_id', bookingId)
		.in('kind', ['balance', 'no_show_charge'])
		.in('status', ['succeeded', 'pending']);
	if (error) throw error;
	return (data ?? []).reduce((total, payment) => total + Number(payment.amount), 0);
}

export async function chargeNoShowBalance(
	bookingId: string,
	origin: string,
): Promise<{ status: 'charged' | 'payment_link_sent' | 'nothing_to_charge' | 'failed'; message?: string }> {
	const details = await loadBookingDetails({ id: bookingId });
	if (!details) return { status: 'failed', message: 'booking_not_found' };
	if (details.balanceAmount <= 0 || details.hasInsurance) return { status: 'nothing_to_charge' };

	const amountDue = (toCents(details.balanceAmount) - toCents(await balanceAlreadyCollected(details.id))) / 100;
	if (amountDue <= 0) return { status: 'nothing_to_charge' };

	if (!details.stripeCustomerId || !details.stripePaymentMethodId) {
		try {
			return await sendBalancePaymentLink(details, origin, amountDue);
		} catch (error) {
			return { status: 'failed', message: error instanceof Error ? error.message : 'payment_link_failed' };
		}
	}

	try {
		const paymentIntent = await stripe.paymentIntents.create(
			{
				amount: toCents(amountDue),
				currency: details.currency.toLowerCase(),
				customer: details.stripeCustomerId,
				payment_method: details.stripePaymentMethodId,
				off_session: true,
				confirm: true,
				description: `Saldo por no presentarse, reserva ${details.code}`,
				metadata: { booking_id: details.id, booking_code: details.code, kind: 'no_show_charge' },
			},
			{ idempotencyKey: `no_show_charge_${details.id}_${toCents(amountDue)}` },
		);

		if (paymentIntent.status === 'requires_action') return await sendBalancePaymentLink(details, origin, amountDue);

		const chargedAmount = paymentIntent.amount / 100;
		await recordPayment({
			bookingId: details.id,
			providerRef: paymentIntent.id,
			kind: 'no_show_charge',
			status: paymentIntent.status === 'succeeded' ? 'succeeded' : 'pending',
			amount: chargedAmount,
			currency: paymentIntent.currency,
		});

		if (paymentIntent.status === 'succeeded') {
			await sendBookingEmail('no_show_charged', details.id, { origin, chargedAmount }).catch((error) =>
				console.error('no_show_email_not_sent', { bookingId, error }),
			);
		}

		return { status: 'charged' };
	} catch (error) {
		if (error instanceof Stripe.errors.StripeError && error.code === 'authentication_required') {
			try {
				return await sendBalancePaymentLink(details, origin, amountDue);
			} catch (linkError) {
				return { status: 'failed', message: linkError instanceof Error ? linkError.message : 'payment_link_failed' };
			}
		}

		const message = error instanceof Error ? error.message : 'no_show_charge_failed';
		await recordBookingEvent(details.id, 'no_show_charge_failed', { message });
		return { status: 'failed', message };
	}
}
