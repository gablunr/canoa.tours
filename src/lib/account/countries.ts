import { dialCodes } from '../../data/site/dial-codes';

const regionNames = new Intl.DisplayNames(['es'], { type: 'region', fallback: 'none' });
const byName = new Intl.Collator('es').compare;

export const countryOptions = Object.keys(dialCodes)
	.map((code) => ({ value: code, label: regionNames.of(code) }))
	.filter((option): option is { value: string; label: string } => Boolean(option.label) && option.label !== option.value)
	.sort((a, b) => byName(a.label, b.label));
