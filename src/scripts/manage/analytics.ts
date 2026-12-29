function initLiveRefresh(content: HTMLElement) {
	const status = document.querySelector<HTMLElement>('[data-refresh-status]');
	let timer: ReturnType<typeof setTimeout>;
	let current: AbortController | null = null;
	function schedule(immediate = false) {
		clearTimeout(timer);
		current?.abort();
		if (document.hidden) return;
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
			if (request.signal.aborted || document.hidden || content.matches(':focus-within')) return;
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

	document.addEventListener('visibilitychange', () => schedule(true));
	schedule();
}

export function returnOnAdSpend(total: number, spend: number) {
	if (!Number.isFinite(total) || !Number.isFinite(spend) || spend <= 0) return '—';
	return (total / spend).toLocaleString('es', { maximumFractionDigits: 2 }) + '×';
}

function initCalculator(section: HTMLElement) {
	const campaign = section.querySelector('select');
	const spend = section.querySelector('input');
	const result = section.querySelector('output');
	if (!campaign || !spend || !result) return;
	const update = () => { result.value = returnOnAdSpend(Number(campaign.value), spend.valueAsNumber); };
	campaign.addEventListener('change', update);
	spend.addEventListener('input', update);
	update();
}

function initDateRange(form: HTMLFormElement) {
	const from = form.querySelector<HTMLInputElement>('[name="from"]');
	const to = form.querySelector<HTMLInputElement>('[name="to"]');
	if (!from || !to) return;
	const earliest = from.min;
	const today = to.max;
	const update = () => {
		to.min = from.value || earliest;
		from.max = to.value || today;
		to.required = !!from.value;
		from.required = !!to.value;
	};
	from.addEventListener('input', update);
	to.addEventListener('input', update);
	update();
}

export function initAnalyticsControls() {
	const calculator = document.querySelector<HTMLElement>('[data-campaign-calculator]');
	if (calculator) initCalculator(calculator);
	const dates = document.querySelector<HTMLFormElement>('[data-traffic-filters]');
	if (dates) initDateRange(dates);
	const liveContent = document.querySelector<HTMLElement>('[data-analytics-live]');
	if (liveContent) initLiveRefresh(liveContent);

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
