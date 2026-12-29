const editorialRevisions = {
	tours: '2026-12-28T22:57:46Z',
	destinations: '2026-12-28T22:57:46Z',
	home: '2026-12-28T22:57:47Z',
	catalog: '2026-12-28T22:57:47Z',
	about: '2026-12-28T22:57:47Z',
	legal: '2026-12-28T22:57:47Z',
	reviews: '2026-12-28T22:57:47Z',
};

export function contentModifiedAt(section: keyof typeof editorialRevisions, dataDate?: string | Date) {
	const editorial = new Date(editorialRevisions[section]);
	const source = dataDate && new Date(dataDate);
	return source && source > editorial ? source : editorial;
}
