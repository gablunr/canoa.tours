import { formatPrice } from '../../lib/format';
import { catalogPrice, type CatalogRate } from './catalog-pricing';

type SortKey = 'price' | 'hours';
type SortDirection = 'ascending' | 'descending';

const countText = (count: number) => `${count} ${count === 1 ? 'excursión' : 'excursiones'}`;

export function initCatalogComparison(root: HTMLElement) {
	const body = root.querySelector<HTMLElement>('[data-comparison-body]');
	const rows = Array.from(root.querySelectorAll<HTMLTableRowElement>('[data-comparison-row]'));
	const zoneSelect = root.querySelector<HTMLSelectElement>('[data-comparison-zone]');
	const zoneName = root.querySelector<HTMLElement>('[data-comparison-zone-name]');
	const dayInputs = Array.from(root.querySelectorAll<HTMLInputElement>('input[name="comparison-day"]'));
	const pregnancy = root.querySelector<HTMLInputElement>('[data-comparison-pregnancy]');
	const wheelchair = root.querySelector<HTMLInputElement>('[data-comparison-wheelchair]');
	const sortButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-sort]'));
	const toggle = root.querySelector<HTMLButtonElement>('[data-comparison-toggle]');
	const empty = root.querySelector<HTMLElement>('[data-comparison-empty]');
	const count = root.querySelector<HTMLElement>('[data-comparison-count]');
	const reset = root.querySelector<HTMLButtonElement>('[data-comparison-reset]');
	if (!body || rows.length === 0 || !zoneSelect || !toggle) return;

	const catalog = root.closest<HTMLElement>('[data-catalog]')!;
	const upperZone = catalog.querySelector<HTMLSelectElement>('#catalog-zone')!;
	const groupSize = root.querySelector<HTMLSelectElement>('[data-key="isla-saona/privada"] [data-group-size]');
	const notice = catalog.querySelector<HTMLElement>('[data-catalog-notice]');
	const groups = catalog.querySelectorAll<HTMLElement>('[data-catalog-group]');
	const products = rows.map((row) => {
		const card = catalog.querySelector<HTMLElement>(`[data-catalog-key="${CSS.escape(row.dataset.key!)}"]`)!;
		const departure = card.querySelector<HTMLElement>('[data-tour-departure]')!;
		return {
			row, card, departure, originalDeparture: departure.textContent,
			rate: JSON.parse(row.dataset.rate!) as CatalogRate,
		};
	});

	const collapsedRowsBySize = JSON.parse(root.dataset.collapsedRows ?? '{}') as Partial<Record<'phone' | 'tablet' | 'desktop', number>>;
	const tabletQuery = matchMedia('(min-width: 48rem)');
	const desktopQuery = matchMedia('(min-width: 64rem)');
	const collapsedRows = () =>
		(desktopQuery.matches ? collapsedRowsBySize.desktop : tabletQuery.matches ? collapsedRowsBySize.tablet : collapsedRowsBySize.phone) ??
		rows.length;
	let sortKey: SortKey = 'price';
	let sortDirection: SortDirection = 'ascending';
	let expanded = false;

	const selectedDay = () => dayInputs.find((input) => input.checked)?.value ?? '';

	const matches = (row: HTMLTableRowElement, day: string) => {
		if (day && !row.dataset.days?.split(' ').includes(day)) return false;
		if (pregnancy?.checked && row.dataset.pregnancy !== 'allowed' && row.dataset.pregnancy !== 'limited') return false;
		if (wheelchair?.checked && row.dataset.wheelchair !== 'true') return false;
		return true;
	};

	const sortRows = () => {
		const factor = sortDirection === 'ascending' ? 1 : -1;
		const value = (row: HTMLTableRowElement, key: SortKey) => Number(row.dataset[key]);
		const other: SortKey = sortKey === 'price' ? 'hours' : 'price';
		const missing = (row: HTMLTableRowElement) => !Number.isFinite(value(row, 'price')) || (sortKey === 'hours' && !(value(row, 'hours') > 0));
		const sorted = [...rows].sort(
			(a, b) => Number(missing(a)) - Number(missing(b)) || factor * (value(a, sortKey) - value(b, sortKey)) || value(a, other) - value(b, other),
		);
		if (sorted.some((row, index) => body.children[index] !== row)) body.append(...sorted);

		for (const button of sortButtons) {
			const column = button.closest('th');
			if (!column) continue;
			if (button.dataset.sort === sortKey) column.setAttribute('aria-sort', sortDirection);
			else column.removeAttribute('aria-sort');
		}
	};

	const updatePrices = (zone: string) => {
		upperZone.value = zoneSelect.value = zone;
		const zoneLabel = zoneSelect.selectedOptions[0]?.textContent ?? '';
		if (zoneName) zoneName.textContent = zone ? zoneLabel : '';
		const size = Number(groupSize?.value ?? 2);
		const showGroup = groupSize && products.some(({ row, rate }) => row.dataset.key === 'isla-saona/privada' && Number.isFinite(rate.pickupFees[zone]));
		const groupNotice = showGroup ? ` La lancha privada se calcula para ${size} ${size === 1 ? 'adulto' : 'adultos'}.` : '';
		if (notice) notice.textContent = zone
			? `Precios con recogida en ${zoneLabel}.${groupNotice}`
			: 'Mostramos el precio base. Elige la zona para sumar el traslado.';
		for (const { row, card, departure, originalDeparture, rate } of products) {
			const vehicle = rate.pricePer === 'group' && row.dataset.key?.startsWith('aventura/');
			const { amount, unit, pickup, child } = catalogPrice(rate, zone, size, vehicle);
			row.dataset.price = String(amount ?? Infinity);
			card.dataset.price = String(amount ?? Infinity);
			for (const item of [row, card]) {
				item.querySelector<HTMLElement>('[data-tour-price]')!.textContent = amount === null ? 'Sin recogida' : formatPrice(amount);
				item.querySelector<HTMLElement>('[data-tour-unit]')!.textContent = unit;
			}
			departure.textContent = zone ? (amount === null ? pickup : `Recogida en ${zoneLabel}`) : originalDeparture;
			row.querySelector<HTMLElement>('[data-comparison-pickup]')!.textContent = pickup;
			const childLine = row.querySelector<HTMLElement>('[data-child-price]');
			if (childLine) {
				childLine.hidden = child === undefined;
				if (child !== undefined) childLine.querySelector('strong')!.textContent = formatPrice(child);
			}
			const groupField = row.querySelector<HTMLElement>('[data-group-size-field]');
			if (groupField) groupField.hidden = !!vehicle || !zone || amount === null;
		}
		sortRows();
	};

	let previousDay: string | undefined;
	const update = () => {
		for (const group of groups) {
			const cards = Array.from(group.querySelectorAll<HTMLElement>('[data-catalog-key]:not([hidden])'));
			if (!cards.length) continue;
			const minimum = Math.min(...cards.map((card) => Number(card.dataset.price)));
			const from = group.querySelector<HTMLElement>('[data-catalog-from]')!;
			from.textContent = countText(cards.length) + (Number.isFinite(minimum) ? `, desde ${formatPrice(minimum)}` : '');
		}
		const day = selectedDay();
		for (const row of rows) {
			row.toggleAttribute('data-excluded', !matches(row, day));
			if (day === previousDay) continue;
			for (const dot of row.querySelectorAll<HTMLElement>('[data-weekday]')) {
				dot.toggleAttribute('data-selected', dot.dataset.weekday === day);
			}
		}

		previousDay = day;

		const visible = Array.from(body.querySelectorAll<HTMLTableRowElement>('[data-comparison-row]')).filter(
			(row) => !row.hidden && !row.hasAttribute('data-excluded'),
		);
		const limit = collapsedRows();
		visible.forEach((row, index) => row.toggleAttribute('data-collapsed', !expanded && index >= limit));
		for (const row of rows) if (row.hidden || row.hasAttribute('data-excluded')) row.removeAttribute('data-collapsed');

		const foldable = visible.length > limit;
		toggle.hidden = !foldable;
		toggle.setAttribute('aria-expanded', String(expanded));
		toggle.textContent = expanded ? 'Ver menos' : `Ver las ${countText(visible.length)}`;
		if (empty) empty.hidden = visible.length > 0;
		if (count) {
			count.textContent =
				visible.length === 0 ? '' : foldable && !expanded ? `${limit} de ${countText(visible.length)}` : countText(visible.length);
		}
	};

	for (const button of sortButtons) {
		button.addEventListener('click', () => {
			const key = button.dataset.sort as SortKey;
			sortDirection = key === sortKey && sortDirection === 'ascending' ? 'descending' : 'ascending';
			sortKey = key;
			sortRows();
			update();
		});
	}

	toggle.addEventListener('click', () => {
		expanded = !expanded;
		update();
		if (!expanded) root.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
	});

	reset?.addEventListener('click', () => {
		const anyDay = dayInputs.find((input) => input.value === '');
		if (anyDay) anyDay.checked = true;
		if (pregnancy) pregnancy.checked = false;
		if (wheelchair) wheelchair.checked = false;
		update();
	});

	for (const select of [upperZone, zoneSelect]) {
		select.disabled = false;
		select.addEventListener('change', () => {
			updatePrices(select.value);
			update();
			history.replaceState({ ...history.state, catalogZone: select.value }, '');
		});
	}
	groupSize?.addEventListener('change', () => {
		updatePrices(zoneSelect.value);
		history.replaceState({ ...history.state, catalogSize: groupSize.value }, '');
	});
	root.addEventListener('change', (event) => {
		if (event.target !== zoneSelect) update();
	});
	tabletQuery.addEventListener('change', update);
	desktopQuery.addEventListener('change', update);

	catalog.addEventListener('catalog:filter', update);

	const restore = () => {
		const savedZone = history.state?.catalogZone;
		const savedSize = history.state?.catalogSize;
		if (groupSize && Array.from(groupSize.options).some(({ value }) => value === savedSize)) groupSize.value = savedSize;
		const validZone = Array.from(zoneSelect.options).some(({ value }) => value === savedZone);
		updatePrices(validZone ? savedZone : zoneSelect.value);
		update();
	};
	restore();
	window.addEventListener('pageshow', (event) => {
		if (event.persisted) restore();
	});
}
