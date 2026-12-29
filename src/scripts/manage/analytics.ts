const exclusionKey = 'canoa:exclude-analytics';

function initExclusion(control: HTMLInputElement) {
	const status = document.querySelector<HTMLElement>('[data-exclusion-status]');
	function sync(change = false) {
		try {
			if (change && control.checked) {
				localStorage.setItem(exclusionKey, '1');
				sessionStorage.removeItem('canoa:metrics-session');
				sessionStorage.removeItem('canoa:utm');
			} else if (change) {
				localStorage.removeItem(exclusionKey);
			}
			control.checked = localStorage.getItem(exclusionKey) === '1';
			control.disabled = false;
			if (status) status.textContent = control.checked
				? 'Las visitas desde este navegador no se contabilizan.'
				: 'Las visitas se miden según tus preferencias de privacidad.';
		} catch {
			control.disabled = true;
			if (status) status.textContent = 'El navegador ha bloqueado el almacenamiento de preferencias.';
		}
	}
	sync();
	control.addEventListener('change', () => sync(true));
	window.addEventListener('storage', (event) => {
		if (event.key === exclusionKey || event.key === null) sync();
	});
	window.addEventListener('pageshow', () => sync());
}

function initLiveRefresh(control: HTMLInputElement, content: HTMLElement) {
	const status = document.querySelector<HTMLElement>('[data-refresh-status]');
	let timer: ReturnType<typeof setTimeout>;
	let current: AbortController | null = null;
	function schedule(immediate = false) {
		clearTimeout(timer);
		current?.abort();
		if (!control.checked || document.hidden) return;
		timer = setTimeout(refresh, immediate ? 0 : 60_000);
	}

	async function refresh() {
		const request = new AbortController();
		current = request;
		try {
			const response = await fetch(window.location.href, { cache: 'no-store', redirect: 'error', signal: request.signal });
			if (!response.ok) throw new Error();
			const page = new DOMParser().parseFromString(await response.text(), 'text/html');
			const fragment = page.querySelector('[data-analytics-live]');
			if (!fragment) throw new Error();
			if (request.signal.aborted || document.hidden || !control.checked || content.matches(':focus-within')) return;
			const health = page.querySelector('[data-analytics-health]');
			if (health) document.querySelector('[data-analytics-health]')?.replaceChildren(...health.childNodes);
			content.replaceChildren(...fragment.childNodes);
			if (status) status.textContent = '';
		} catch {
			if (status && !request.signal.aborted) status.textContent = 'No se pudo actualizar. Se conserva la última lectura.';
		} finally {
			if (!request.signal.aborted) schedule();
		}
	}

	control.disabled = false;
	control.addEventListener('change', () => schedule(true));
	document.addEventListener('visibilitychange', () => schedule(true));
	schedule();
}

export function initAnalyticsControls() {
	const exclusionControl = document.querySelector<HTMLInputElement>('[data-analytics-exclude]');
	if (exclusionControl) initExclusion(exclusionControl);
	const refreshControl = document.querySelector<HTMLInputElement>('[data-analytics-refresh]');
	const liveContent = document.querySelector<HTMLElement>('[data-analytics-live]');
	if (refreshControl && liveContent) initLiveRefresh(refreshControl, liveContent);

	for (const section of document.querySelectorAll<HTMLElement>('[data-analytics-table]')) {
		const select = section.querySelector('select');
		const body = section.querySelector('tbody');
		if (!select || !body) continue;
		section.querySelector('[data-sort-control]')?.removeAttribute('hidden');
		const headers = section.querySelectorAll('thead th');
		const rows = Array.from(body.rows);
		const search = section.querySelector<HTMLInputElement>('input[type="search"]');
		const empty = section.querySelector<HTMLElement>('[data-no-matches]');
		const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
		const names = rows.map((row) => fold(row.cells[0].querySelector('span')?.textContent ?? ''));
		const filter = () => {
			const term = fold(search?.value ?? '');
			rows.forEach((row, i) => { row.hidden = !names[i].includes(term); });
			if (empty) empty.hidden = rows.some((row) => !row.hidden);
		};
		if (search) {
			search.addEventListener('input', filter);
			filter();
		}
		const toggles = section.querySelectorAll<HTMLButtonElement>('[data-tour-expand]');
		for (const button of toggles) {
			button.hidden = false;
			button.addEventListener('click', () => button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true')));
		}
		const sort = () => {
			const index = Number(select.value) + 1;
			if (rows[0]?.cells[index]?.hasAttribute('data-extra')) {
				for (const button of toggles) button.setAttribute('aria-expanded', 'true');
			}
			const value = (row: HTMLTableRowElement) => Number(row.cells[index].dataset.value);
			headers.forEach((header) => header.removeAttribute('aria-sort'));
			headers[index].setAttribute('aria-sort', 'descending');
			body.replaceChildren(...rows.slice().sort((a, b) => value(b) - value(a)));
		};
		select.addEventListener('change', sort);
		if (select.selectedIndex > 0) sort();
	}
}
