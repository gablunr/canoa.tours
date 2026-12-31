import { guideEmbed, type GuideEmbed } from '../../lib/guides/guide-embeds';

const creditKeys = ['source', 'creator', 'license', 'licenseUrl'] as const;

export function embedFields(block: GuideEmbed) {
	const fields: Record<string, string> = { block: block.type === 'widget' ? block.kind : block.type };
	for (const [key, entry] of Object.entries(block)) {
		if (typeof entry === 'string' && !['type', 'kind'].includes(key)) fields[key === 'title' ? 'heading' : key] = entry;
	}
	if (block.type === 'widget') {
		fields.items = block.items?.join('\n') ?? '';
		if (block.brandTitle !== undefined) fields.brandTitle = block.brandTitle ? 'brand' : 'plain';
	}
	if (block.type === 'postcard') block.choices.forEach(([choice, response], i) => {
		fields['choice' + i] = choice;
		fields['response' + i] = response;
	});
	return fields;
}

export function readEmbedFields(value: (name: string) => string, file = false) {
	const kind = value('block');
	const data: Record<string, unknown> = kind === 'figure' || kind === 'postcard' ? { type: kind } : { type: 'widget', kind };
	if (file || (kind === 'cover' && (value('src') || value('alt'))) || data.type !== 'widget') {
		data.src = file ? 'pending.jpg' : value('src');
		data.alt = value('alt');
	}
	if (kind === 'figure' || kind === 'cover') {
		for (const key of creditKeys) if (value(key)) data[key] = value(key);
	}
	if (kind === 'figure') data.caption = value('caption');
	if (kind === 'postcard') {
		data.question = value('question');
		data.choices = Array.from({ length: 8 }, (_, i) => [value('choice' + i), value('response' + i)]).filter(row => row.some(Boolean));
	}
	if (data.type === 'widget') {
		if (value('heading')) data.title = value('heading');
		if (['days', 'related', 'checklist'].includes(kind) && value('items')) data.items = value('items').split('\n').filter(item => item.trim());
		if (kind === 'cover') {
			for (const key of ['seoTitle', 'secondCredit']) if (value(key)) data[key] = value(key);
			if (value('brandTitle')) data.brandTitle = value('brandTitle') === 'brand';
		}
	}

	return guideEmbed.safeParse(data);
}
