import { formatPrice } from '../format';
import type { Quote, QuoteLine } from './pricing';

export interface SummaryContext {
	hasPickup: boolean;
	commonFare: boolean;
	couponCode: string | null;
}

interface SummaryRow {
	label: string;
	amount: string;
}

const signedPrice = (amount: number) => (amount < 0 ? `-${formatPrice(Math.abs(amount))}` : formatPrice(amount));

function lineLabel(line: QuoteLine, context: SummaryContext) {
	if (line.key === 'adults') return `${context.commonFare ? 'Participantes' : 'Adultos'} × ${line.quantity}`;
	if (line.key === 'children') return `Niños × ${line.quantity}`;
	if (line.key === 'group') return 'Grupo';
	if (line.key === 'pickup') return `Recogida × ${line.quantity}`;
	if (line.key === 'insurance') return `Seguro × ${line.quantity}`;
	return context.couponCode ? `Cupón ${context.couponCode}` : 'Cupón';
}

export function summaryRows(quote: Quote, context: SummaryContext): SummaryRow[] {
	const rows = quote.lines.map((line) => ({ label: lineLabel(line, context), amount: signedPrice(line.amount) }));
	if (quote.lines.some((line) => line.key === 'pickup')) return rows;

	const pickupRow = { label: 'Recogida', amount: quote.pickupPending ? (context.hasPickup ? 'Zona por confirmar' : 'Según la zona') : 'Sin cargo' };
	const extrasStart = quote.lines.findIndex((line) => line.key === 'insurance' || line.key === 'discount');
	const insertAt = extrasStart === -1 ? rows.length : extrasStart;
	return [...rows.slice(0, insertAt), pickupRow, ...rows.slice(insertAt)];
}

export const totalLabel = (quote: Quote) => quote.pickupPending ? 'Subtotal sin traslado' : 'Total';
