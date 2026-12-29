export const eventNames = [
	'page_view',
	'comparison_view',
	'comparison_used',
	'tour_selected',
	'whatsapp_click',
	'date_selected',
	'details_step',
	'details_completed',
	'payment_step',
	'payment_ready',
	'payment_submitted',
	'checkout_error',
	'web_vital',
] as const;

export const vitalNames = ['LCP', 'INP', 'CLS', 'FCP', 'TTFB'] as const;
export const reasons = ['booking_create', 'payment_load', 'payment_confirm', 'availability', 'pickup', 'quote', 'comparison', 'link'] as const;

export type EventName = typeof eventNames[number];
export type VitalName = typeof vitalNames[number];
export type EventReason = typeof reasons[number];
export type Campaign = { source?: string; medium?: string; campaign?: string };
export type Acquisition = Campaign & { referrer?: string };
export type AnalyticsEvent = Acquisition & {
	id: string;
	at: string;
	name: EventName;
	path: string;
	tour?: string;
	metric?: VitalName;
	value?: number;
	reason?: EventReason;
};

export type AnalyticsBatch = { session: string; events: AnalyticsEvent[] };
