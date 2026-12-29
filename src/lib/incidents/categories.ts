export const categories = {
	javascript: 'Error de JavaScript',
	promise: 'Operación del navegador interrumpida',
	database: 'Conexión con Supabase',
	checkout: 'Inicio del pago',
	webhook: 'Notificación de Stripe',
	confirmation: 'Pago sin confirmar',
	email: 'Envío de correo',
	server: 'Error del servidor',
};

export type Category = keyof typeof categories;
export type BrowserCategory = 'javascript' | 'promise';
export type ServerCategory = Exclude<Category, BrowserCategory>;
export type IncidentDevice = 'mobile' | 'desktop' | 'tablet' | 'server';

export const isCritical = (category: Category): category is ServerCategory => category !== 'javascript' && category !== 'promise';

export type IncidentReport = {
	groups: { category: Category; page: string; device: IncidentDevice; hits: number; latest: string }[];
	pending: number;
	deliveryFailed: boolean;
};
