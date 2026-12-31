import { CANOA_ANALYTICS_ENABLED } from 'astro:env/server';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from 'astro:env/client';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../supabase/types';
import { buildCatalog, type Catalog } from './catalog';

export const enabled = !import.meta.env.DEV && CANOA_ANALYTICS_ENABLED === true;

let catalog: { expires: number; request: Promise<Catalog> } | undefined;

async function queryCatalog() {
	const client = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
	const signal = AbortSignal.timeout(4500);
	const [products, guides, comparisons] = await Promise.all([
		client.from('products').select('destination_slug, translations:product_translations(slug, locale, name)').eq('status', 'active').abortSignal(signal),
		client.from('guides').select('silo,slug,title').eq('status', 'published').eq('locale', 'es').abortSignal(signal),
		client.from('guides').select('slug').eq('status', 'published').eq('locale', 'es')
			.contains('sections', JSON.stringify([{ blocks: [{ type: 'widget', kind: 'islands' }] }])).abortSignal(signal),
	]);
	if (products.error || guides.error) throw new Error('analytics_catalog_unavailable');
	const interactive = new Set(comparisons.data?.map(row => row.slug));
	return buildCatalog(products.data, guides.data.map(row => ({ ...row, hasComparison: interactive.has(row.slug) })));
}

export function analyticsCatalog() {
	if (catalog && catalog.expires > Date.now()) return catalog.request;
	const request = queryCatalog();
	catalog = { request, expires: Date.now() + 900000 };
	request.catch(() => {
		if (catalog?.request === request) catalog.expires = Date.now() + 10000;
	});
	return request;
}
