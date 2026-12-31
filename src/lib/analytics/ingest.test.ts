import type { APIContext } from 'astro';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../../pages/api/analytics';
import { buildCatalog } from './catalog';
import { diagnostics, deviceOf, limiter, parseBatch, readBatch } from './ingest';
import { vitalNames } from './events';

const backend = vi.hoisted(() => ({
	rpc: vi.fn(),
	abortSignal: vi.fn(),
	catalog: vi.fn(),
	config: { enabled: true },
}));

vi.mock('../supabase/admin', () => ({ supabaseAdmin: { rpc: backend.rpc } }));
vi.mock('./runtime', () => ({
	analyticsCatalog: backend.catalog,
	get enabled() { return backend.config.enabled; },
}));

const destinations = {
	'isla-saona': ['catamaran', 'vip-4-playas', 'first-class', 'privada'],
	'santo-domingo': ['clasica', 'vip'],
	'isla-catalina': ['buceo', 'snorkel'],
	samana: ['3-maravillas', 'cayo-levantado-el-limon'],
	'fiesta-punta-cana': ['coco-bongo', 'imagine-cave', 'party-boat'],
	'aventura-punta-cana': ['buggies', 'buggies-bayahibe', 'buggies-predator', 'parasailing', 'safari', 'seaquarium', 'speed-boat'],
};
const products = Object.entries(destinations).flatMap(([destination_slug, slugs]) =>
	slugs.map((slug) => ({ destination_slug, translations: [{ locale: 'es', slug, name: slug }] })),
);
const islandGuideHref = '/guias/isla-saona-o-isla-catalina';
const guides = [
	{ silo: 'general', slug: 'isla-saona-o-isla-catalina', title: 'Comparativa publicada', hasComparison: true },
	{ silo: 'general', slug: 'cuantas-excursiones-hacer-en-punta-cana' },
	{ silo: 'aventura', slug: 'que-ropa-llevar-a-los-buggies' },
	{ silo: 'fiesta', slug: 'que-saber-antes-de-ir-a-coco-bongo' },
	{ silo: 'isla-catalina', slug: 'snorkel-o-buceo-en-isla-catalina' },
	{ silo: 'isla-saona', slug: 'que-llevar-a-isla-saona' },
	{ silo: 'samana', slug: 'como-es-un-dia-en-samana' },
	{ silo: 'santo-domingo', slug: 'que-ver-en-la-zona-colonial' },
];
const catalog = buildCatalog(products, guides);
const session = crypto.randomUUID();
const tour = '/isla-saona/first-class';
const event = (extra: object = {}) => ({ id: crypto.randomUUID(), at: new Date().toISOString(), name: 'page_view', path: tour, ...extra });
const body = (...events: object[]) => ({ session, events });
const parse = (extra: object) => parseBatch(body(event(extra)), catalog, new Headers());

describe('inventario y contrato de eventos', () => {
	it('reconoce comparadores por el bloque publicado sin depender de una URL fija', () => {
		const inventory = buildCatalog(products, [
			{ silo: 'general', slug: 'comparar-planes', hasComparison: true },
			{ silo: 'general', slug: 'isla-saona-o-isla-catalina' },
		]);
		expect(inventory.comparisons.has('/guias/comparar-planes')).toBe(true);
		expect(inventory.comparisons.has(islandGuideHref)).toBe(false);
	});

	it('incluye todas las guías publicadas del inventario de prueba y el contacto', () => {
		expect(catalog.pages.size).toBe(46);
		expect(catalog.guides.size).toBe(8);
		expect(catalog.guides.get(islandGuideHref)).toBe('Comparativa publicada');
		expect(catalog.guides.has('/guias')).toBe(false);
		expect(catalog.pages.has(islandGuideHref)).toBe(true);
		expect(catalog.pages.has('/guias/cuantas-excursiones-hacer-en-punta-cana')).toBe(true);
		expect(catalog.pages.has('/aventura-punta-cana/que-ropa-llevar-a-los-buggies')).toBe(true);
		expect(catalog.pages.has('/fiesta-punta-cana/que-saber-antes-de-ir-a-coco-bongo')).toBe(true);
		for (const path of catalog.pages) {
			const batch = body(
				event({ path }), event({ path, name: 'whatsapp_click' }),
				event({ path, name: 'tour_selected', tour, reason: 'link' }),
				...vitalNames.map((metric) => event({ path, name: 'web_vital', metric, value: 0 })),
			);
			expect(parseBatch(batch, catalog, new Headers())?.events.length, path).toBe(8);
		}
	});

	it('retira también el comparador cuando deja de publicarse la guía de islas', () => {
		const unpublished = buildCatalog(products, []);
		expect(unpublished.pages.has(islandGuideHref)).toBe(false);
		expect(unpublished.guides.size).toBe(0);
		expect(unpublished.comparisons.has(islandGuideHref)).toBe(false);
	});

	it.each([
		['ChatGPT.com', 'chatgpt'], ['chat.openai.com', 'chatgpt'], ['claude.ai', 'claude'],
		['www.perplexity.ai', 'perplexity'], ['gemini.google.com', 'gemini'], ['copilot.microsoft.com', 'copilot'],
	])('guarda %s como código compatible con reservas y eventos', (source, code) => {
		expect(parse({ source, medium: 'organic' })?.events[0]).toMatchObject({ channel: 'ai', source: code });
		expect(parse({ source: code })?.events[0]).toMatchObject({ channel: 'ai', source: code });
		expect(parse({ source, medium: 'cpc' })?.events[0].channel).toBe('paid');
	});

	it('acepta los controles del catálogo, la guía de islas y los seis destinos', () => {
		expect(catalog.comparisons.size).toBe(8);
		for (const path of ['/excursiones', islandGuideHref, ...Object.keys(destinations).map((slug) => '/' + slug)]) {
			for (const name of ['comparison_view', 'comparison_used']) expect(parse({ path, name }), path).not.toBeNull();
			expect(parse({ path, name: 'tour_selected', tour, reason: 'comparison' })).not.toBeNull();
		}
	});

	it.each([...catalog.tours.keys()])('asocia los pasos con la ficha %s', (path) => {
		const batch = body(
			...['date_selected', 'details_step', 'details_completed', 'payment_step', 'payment_ready', 'payment_submitted'].map((name) => event({ path, name })),
			...['payment_load', 'payment_confirm', 'booking_create', 'availability', 'pickup', 'quote'].map((reason) => event({ path, name: 'checkout_error', reason })),
		);
		expect(parseBatch(batch, catalog, new Headers())?.events.map((item) => item.tour)).toEqual(Array(12).fill(path));
	});

	it('admite cambios de catálogo sin atribuir pasos a guías o traducciones no publicadas', () => {
		const added = buildCatalog([
			{ destination_slug: 'samana', translations: [{ locale: 'en', name: 'Test', slug: 'test' }, { locale: 'es', name: 'Nuevo', slug: 'nuevo' }] },
		], [{ silo: 'interno', slug: 'prueba' }]);
		expect(added.tours.get('/samana/nuevo')).toBe('Nuevo');
		expect(added.pages.has('/samana/test')).toBe(false);
		expect(added.pages.has('/interno/prueba')).toBe(false);
	});

	it.each([
		{ name: 'purchase' }, { bookingId: 'texto' }, { amount: 100 }, { url: 'https://canoa.tours' }, { email: 'a@example.test' },
		{ path: '/account' }, { path: '/api/analytics' }, { path: '/manage' }, { path: '/booking/confirmed' }, { path: '/desconocido' },
		{ path: tour + '?secret=prueba' }, { path: tour + '#reservar' }, { tour: '/santo-domingo/vip' },
		{ name: 'comparison_used' }, { name: 'tour_selected', reason: 'link' },
		{ name: 'comparison_used', path: '/guias/cuantas-excursiones-hacer-en-punta-cana' }, { name: 'payment_ready', path: islandGuideHref },
		{ name: 'tour_selected', reason: 'comparison', tour: '/isla-saona/privada' },
		{ name: 'payment_ready', path: '/guias' }, { name: 'date_selected', path: '/isla-saona/que-llevar-a-isla-saona' },
		{ name: 'checkout_error' }, { name: 'checkout_error', reason: 'link' }, { name: 'checkout_error', reason: 'texto libre' },
		{ value: 10 }, { name: 'web_vital', value: -1, metric: 'CLS' }, { name: 'web_vital', value: 4e6, metric: 'INP' },
		{ name: 'web_vital', value: 1, metric: 'FID' }, { name: 'web_vital', metric: 'LCP' },
		{ source: 'chatgpt.com.ejemplo.net' }, { source: 'nombre.apellido' }, { source: 'https://chatgpt.com/' },
		{ medium: 'chatgpt.com' }, { campaign: 'chatgpt.com' }, { source: 'a@example.test' }, { campaign: 'nombre y apellidos' }, { medium: 'a'.repeat(65) }, { term: 'libre' }, { content: 'contenido' },
		{ referrer: 'https://dominio.test' }, { referrer: 'a.test/private' }, { referrer: '127.0.0.1' },
		{ country: 'ES' }, { device: 'tablet' }, { channel: 'paid' }, { id: 'sin-uuid' },
	])('descarta el lote completo al recibir %j', (bad) => {
		expect(parseBatch(body(event(), event(bad)), catalog, new Headers())).toBeNull();
	});

	it('impone los límites de tamaño y antigüedad y no acepta metadatos de cliente', () => {
		const now = Date.now();
		const check = (input: unknown) => parseBatch(input, catalog, new Headers(), now);
		const at = (delta: number) => event({ at: new Date(now + delta).toISOString() });
		expect(check(body(at(-1800000), at(120000)))).not.toBeNull();
		expect(check(body(at(-1800001)))).toBeNull();
		expect(check(body(at(120001)))).toBeNull();
		expect(check(body())).toBeNull();
		expect(check(body(...Array.from({ length: 16 }, () => event())))).not.toBeNull();
		expect(check(body(...Array.from({ length: 17 }, () => event())))).toBeNull();
		expect(check({ ...body(event()), session: 'incorrecto' })).toBeNull();
		expect(check({ ...body(event()), user: 'equipo' })).toBeNull();
	});
});

const production = 'https://canoa.tours';
const baseHeaders = { origin: production, 'content-type': 'application/json', 'x-canoa-analytics': '1', 'sec-fetch-site': 'same-origin' };
const request = (payload: string, headers = {}, origin = production) =>
	new Request(origin + '/api/analytics', { method: 'POST', headers: { ...baseHeaders, ...headers }, body: payload });

async function post(req = request(JSON.stringify(body(event()))), ip = '192.0.2.31', analyticsAudience: App.Locals['analyticsAudience'] = 'visitor') {
	return await POST({ request: req, url: new URL(req.url), clientAddress: ip, locals: { analyticsAudience } } as APIContext);
}

describe('POST /api/analytics', () => {
	beforeEach(() => {
		vi.resetAllMocks();
		backend.config.enabled = true;
		backend.catalog.mockResolvedValue(catalog);
		backend.rpc.mockReturnValue({ abortSignal: backend.abortSignal });
		backend.abortSignal.mockResolvedValue({ error: null });
	});

	it('envía una escritura privada con el canal y el dispositivo calculados en servidor', async () => {
		const data = body(event({ source: 'Facebook', medium: 'cpc', campaign: 'navidad', referrer: 'facebook.com' }));
		const res = await post(request(JSON.stringify(data), { 'x-vercel-ip-country': 'DO', 'user-agent': 'iPhone Mobile Safari' }));
		expect(res.status).toBe(204);
		expect(res.headers.get('Cache-Control')).toBe('no-store');
		expect(backend.rpc).toHaveBeenCalledExactlyOnceWith('analytics_ingest', {
			p_session: session,
			p_events: [{ ...eventIdentity(data.events[0]), path: tour, name: 'page_view', campaign: 'navidad', referrer: 'facebook.com', tour, device: 'mobile', channel: 'paid', source: 'facebook', country: 'DO' }],
		});
		expect(backend.abortSignal).toHaveBeenCalledWith(expect.any(AbortSignal));
	});

	it.each(['internal', 'unknown'] as const)('descarta el lote completo de tráfico %s sin registrar datos', async (audience) => {
		const batch = body(event(), event({ name: 'date_selected' }), event({ name: 'web_vital', metric: 'LCP', value: 1500 }));
		const res = await post(request(JSON.stringify(batch)), undefined, audience);
		expect(res.status).toBe(204);
		expect(await res.text()).toBe('');
		expect(backend.catalog).not.toHaveBeenCalled();
		expect(backend.rpc).not.toHaveBeenCalled();
	});

	it('la pausa detiene la escritura antes de consultar el catálogo', async () => {
		backend.config.enabled = false;
		expect((await post()).status).toBe(403);
		expect(backend.catalog).not.toHaveBeenCalled();
		expect(backend.rpc).not.toHaveBeenCalled();
	});

	it.each([
		[{ origin: 'https://otro.test' }, 403], [{ origin: 'null' }, 403], [{ 'x-canoa-analytics': '' }, 403],
		[{ 'sec-fetch-site': 'cross-site' }, 403], [{ 'content-type': 'text/plain' }, 415],
		[{ 'user-agent': 'Googlebot' }, 204], [{ 'user-agent': 'Chrome-Lighthouse' }, 204], [{ 'user-agent': 'HeadlessChrome' }, 204],
	] as const)('no escribe al recibir %j', async (headers, status) => {
		expect((await post(request(JSON.stringify(body(event())), headers))).status).toBe(status);
		expect(backend.catalog).not.toHaveBeenCalled();
		expect(backend.rpc).not.toHaveBeenCalled();
	});

	it('rechaza JSON inválido y limita los bytes aunque falte o mienta Content-Length', async () => {
		const oversized = JSON.stringify('é'.repeat(6144));
		const rejected = diagnostics.rejected;
		for (const req of [request('{'), request('{}', { 'content-length': '12289' }), request(oversized), request(oversized, { 'content-length': '1' })]) {
			expect((await post(req)).status).toBe(400);
		}
		expect(diagnostics.rejected).toBe(rejected + 4);
		expect(backend.catalog).not.toHaveBeenCalled();
		expect(backend.rpc).not.toHaveBeenCalled();
		expect(await readBatch(request(JSON.stringify('a'.repeat(12286))))).toHaveLength(12286);
	});

	it('no revela datos privados si falla el catálogo o Supabase', async () => {
		const failures = diagnostics.failures;
		backend.catalog.mockRejectedValueOnce(new Error('interno'));
		backend.abortSignal.mockResolvedValueOnce({ error: { message: 'interno' } });
		for (let attempt = 0; attempt < 2; attempt++) {
			const response = await post();
			expect(response.status).toBe(503);
			expect(await response.text()).toBe('');
		}
		expect(diagnostics.failures).toBe(failures + 2);
		backend.abortSignal.mockResolvedValueOnce({ error: { message: 'analytics_session_limit' } });
		expect((await post()).status).toBe(429);
	});

	it('aplica cuotas por cliente y por minuto, con recuperación tras la ventana', () => {
		const permit = limiter();
		for (let client = 0; client < 15; client++) {
			for (let call = 0; call < 80; call++) expect(permit(String(client), 100)).toBe(true);
			expect(permit(String(client), 200)).toBe(false);
		}
		expect(permit('otro', 300)).toBe(false);
		expect(permit('otro', 60000)).toBe(true);
	});

	it('distingue teléfono, tableta y ordenador y descarta cabeceras de país inválidas', () => {
		expect(deviceOf('Mozilla iPad Mobile Safari')).toBe('tablet');
		expect(deviceOf('Android 13')).toBe('tablet');
		expect(deviceOf('Android Mobile')).toBe('mobile');
		expect(deviceOf('Macintosh')).toBe('desktop');
		expect(parseBatch(body(event()), catalog, new Headers({ 'x-vercel-ip-country': 'Spain' }))?.events[0].country).toBeUndefined();
	});
});

function eventIdentity(item: object) {
	const { id, at } = item as ReturnType<typeof event>;
	return { id, at };
}
