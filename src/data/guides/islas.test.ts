import { expect, it, vi } from 'vitest';
import { islandsContent } from './islas';
import { tourDetails, type TourDetails } from '../tours/tours';

vi.mock('../tours/tours', async () => ({
	tourDetails: [],
	tourDetailsHref: (tour: TourDetails) => '/' + tour.productKey,
	scheduleWhen: (await import('../tours/schedule-text')).scheduleWhen,
}));

it('compara las edades y los días con los datos de las salidas actuales', () => {
	const vip = { productKey: 'isla-saona/vip-4-playas', days: ['monday'], price: 79, childPrice: { fromAge: 3, toAge: 10, amount: 59 } };
	const reef = { productKey: 'isla-catalina/snorkel', days: ['monday', 'friday'], price: 65, childPrice: { fromAge: 4, toAge: 11, amount: 45 } };
	tourDetails.push(vip as TourDetails, reef as TourDetails);
	const text = () => JSON.stringify(islandsContent().sections);
	expect(text()).toContain('11 años</strong>, en Saona VIP paga como adulto (US$79) y en Catalina aún paga US$45');
	expect(text()).toContain('también sale los viernes');
	vip.days.push('friday');
	vip.childPrice.toAge = 11;
	expect(text()).not.toContain('en Saona VIP paga como adulto');
	expect(text()).not.toContain('también sale los viernes');
});

it('enlaza solo las guías que siguen publicadas', () => {
	const slug = 'snorkel-o-buceo-en-isla-catalina';
	const href = '/isla-catalina/' + slug;
	const active = islandsContent(key => key === slug ? href : undefined);
	expect(JSON.stringify(active)).toContain(href);
	expect(JSON.stringify(islandsContent(() => undefined))).not.toContain(href);
});
