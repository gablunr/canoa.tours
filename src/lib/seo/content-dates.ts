const editorialRevisions = {
	tours: '2027-01-02T06:39:12Z',
	destinations: '2027-01-02T06:39:12Z',
	home: '2026-12-29T23:57:19Z',
	catalog: '2026-12-30T19:47:38Z',
	about: '2026-12-29T23:57:19Z',
	legal: '2026-12-28T22:57:47Z',
	reviews: '2026-12-28T22:57:47Z',
};

export function contentModifiedAt(section: keyof typeof editorialRevisions, dataDate?: string | Date) {
	const editorial = new Date(editorialRevisions[section]);
	const source = dataDate && new Date(dataDate);
	return source && source > editorial ? source : editorial;
}
