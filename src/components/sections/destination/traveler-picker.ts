export function initTravelers(container: HTMLElement, maxChildren: number) {
	const picker = container.querySelector<HTMLDetailsElement>('[data-travelers]')!;
	const summary = picker.querySelector('summary')!;
	const counts = Array.from(picker.querySelectorAll('select'));
	const [adults, ...bands] = counts;
	const total = picker.querySelector<HTMLInputElement>('input[type=hidden]')!;

	function close() {
		picker.open = false;
		summary.focus({ preventScroll: true });
	}
	const done = picker.querySelector<HTMLElement>('[data-done]')!;
	done.addEventListener('click', close);
	picker.addEventListener('keydown', (event) => {
		if (event.key === 'Escape' && picker.open) close();
	});
	const dismiss = (event: Event) => {
		if (event.target instanceof Node && !picker.contains(event.target)) picker.open = false;
	};
	picker.addEventListener('toggle', () => {
		if (picker.open && done.getBoundingClientRect().bottom + 16 > window.innerHeight) {
			done.scrollIntoView({ block: 'nearest' });
		}
		for (const type of ['pointerdown', 'focusin']) {
			if (picker.open) document.addEventListener(type, dismiss);
			else document.removeEventListener(type, dismiss);
		}
	});

	for (const field of counts) {
		field.disabled = false;
		for (const button of field.parentElement!.querySelectorAll<HTMLButtonElement>('[data-step]')) {
			button.addEventListener('click', () => {
				field.selectedIndex += Number(button.dataset.step);
				field.dispatchEvent(new Event('change', { bubbles: true }));
			});
		}
	}

	return function travelers() {
		const ages: number[] = [];
		for (const band of bands) {
			const count = Math.min(Number(band.value), maxChildren - ages.length);
			band.value = String(count);
			for (let n = 0; n < count; n++) ages.push(Number(band.dataset.band));
		}
		total.value = String(ages.length);
		for (const field of counts) {
			const limit = field === adults ? field.options.length - 1 : Number(field.value) + maxChildren - ages.length;
			for (const option of field.options) option.disabled = option.index > limit;
			(field.previousElementSibling as HTMLButtonElement).disabled = field.selectedIndex === 0;
			(field.nextElementSibling as HTMLButtonElement).disabled = field.selectedIndex >= limit;
		}
		const adultLabel = adults.value === '1' ? '1 adulto' : adults.value + ' adultos';
		const childLabel = ages.length === 1 ? '1 niño' : ages.length + ' niños';
		picker.querySelector('[data-people-summary]')!.textContent = ages.length ? (Number(adults.value) + ages.length) + ' viajeros' : adultLabel;
		picker.querySelector('[data-people-detail]')!.textContent = ages.length ? adultLabel + ' y ' + childLabel : adultLabel;
		return { adults: Number(adults.value), children: ages.length, ages };
	};
}
