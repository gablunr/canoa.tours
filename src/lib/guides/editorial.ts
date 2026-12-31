import type { GuideEmbed } from './guide-embeds';

export type FigureBlock = Extract<GuideEmbed, { type: 'figure' }>;
export type PostcardBlock = Extract<GuideEmbed, { type: 'postcard' }>;
export type WidgetBlock = Extract<GuideEmbed, { type: 'widget' }>;
export type EditorialBlock = GuideEmbed;

export function editorialSettings(sections: unknown) {
	const widgets: WidgetBlock[] = Array.isArray(sections)
		? sections.flatMap(section => Array.isArray(section?.blocks) ? section.blocks : []).filter(block => block?.type === 'widget')
		: [];
	const cover = widgets.find(widget => widget.kind === 'cover');
	const related = widgets.find(widget => widget.kind === 'related')?.items;
	return { cover, related, seoTitle: cover?.seoTitle, brandTitle: cover?.brandTitle };
}
