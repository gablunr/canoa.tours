import { initTravelers } from './traveler-picker';
import { compareTrips, maxChildren, type Selection, type TripRate } from './trip-comparison';

export function initTripComparison(container: HTMLElement) {
	const select = (name: string) => container.querySelector<HTMLSelectElement>(`select[name="${name}"]`);
	const day = select('day');
	const zone = select('zone')!;
	const travelers = initTravelers(container, maxChildren);
	const season = select('season');
	const meeting = container.querySelector<HTMLElement>('[data-trip-meeting]');
	const cards = Array.from(container.querySelectorAll<HTMLElement>('[data-trip-rate]'));
	const rates: TripRate[] = cards.map((card) => JSON.parse(card.dataset.tripRate!));
	const controls = container.querySelectorAll<HTMLSelectElement | HTMLInputElement>('select, input[type="radio"]');

	// Keep the comparison in this page's history entry, without creating crawlable filter URLs.
	for (const control of controls) {
		control.disabled = false;
		const value = history.state?.comparison?.[control.name];
		if (typeof value !== 'string') continue;
		if (control instanceof HTMLInputElement) {
			if (control.value === value) control.checked = true;
		} else if (Array.from(control.options).some((option) => option.value === value)) {
			control.value = value;
		}
	}

	function refresh() {
		const selection: Selection = {
			...travelers(),
			whales: season?.value === 'whales',
			day: (day?.value ?? 'all') as Selection['day'],
			zone: zone.value,
			category: container.querySelector<HTMLInputElement>('input[name="category"]:checked')?.value ?? 'all',
		};
		const { offers, label, difference } = compareTrips(rates, selection);
		const ownTransport = selection.zone === 'port';
		if (meeting) meeting.hidden = !ownTransport;
		container.querySelector('[data-trip-label]')!.textContent = label;
		container.querySelector('[data-trip-difference]')!.textContent = difference;
		const empty = container.querySelector<HTMLElement>('[data-trip-empty]')!;
		empty.hidden = offers.some(({ visible }) => visible);
		const totals = cards.map((card, i) => {
			const { visible, amounts, unavailable } = offers[i];
			card.hidden = !visible;
			const breakdown = card.querySelector<HTMLDetailsElement>('[data-trip-breakdown]')!;
			breakdown.hidden = !amounts;
			if (!amounts) breakdown.open = false;
			const total = amounts?.total ?? unavailable;
			card.querySelector('[data-trip-total]')!.textContent = total;
			card.querySelector<HTMLElement>('[data-quoted]')!.dataset.quoted = String(!!amounts);
			card.querySelector<HTMLElement>('[data-trip-child-line]')!.hidden = !amounts?.childLabel;
			for (const line of card.querySelectorAll<HTMLElement>('[data-trip-pickup], [data-trip-window]')) line.hidden = ownTransport;
			for (const field of card.querySelectorAll<HTMLElement>('[data-trip-field]')) {
				field.textContent = amounts?.[field.dataset.tripField as keyof NonNullable<typeof amounts>] ?? '';
			}
			return visible ? `${rates[i].name} ${total}` : '';
		});
		container.querySelector('[data-trip-announcement]')!.textContent = empty.hidden
			? [...totals, difference].filter(Boolean).join('. ')
			: empty.textContent;
	}

	container.addEventListener('change', () => {
		refresh();
		const comparison: Record<string, string> = {};
		for (const control of controls) {
			if (control instanceof HTMLInputElement && !control.checked) continue;
			comparison[control.name] = control.value;
		}
		history.replaceState({ ...history.state, comparison }, '');
	});
	window.addEventListener('pageshow', refresh);
	refresh();
}
