const editorialRevisions = {
	tours: '2026-12-29T23:57:19Z',
	destinations: '2026-12-29T23:57:19Z',
	home: '2026-12-29T23:57:19Z',
	catalog: '2026-12-30T19:47:38Z',
	seaquarium: '2026-12-30T00:13:49Z',
	about: '2026-12-29T23:57:19Z',
	legal: '2026-12-28T22:57:47Z',
	reviews: '2026-12-28T22:57:47Z',
};

export function contentModifiedAt(section: keyof typeof editorialRevisions, dataDate?: string | Date) {
	const editorial = new Date(editorialRevisions[section]);
	const source = dataDate && new Date(dataDate);
	return source && source > editorial ? source : editorial;
}
