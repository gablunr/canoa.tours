import type { TourDetails } from '../../data/tours/tours';

const familyTours = new Set(['fiesta/party-boat', 'isla-saona/vip-4-playas', 'isla-saona/first-class']);

export function sharedFamilyFare(tour: Pick<TourDetails, 'productKey' | 'pricePer' | 'minAge' | 'childPrice'>) {
	return familyTours.has(tour.productKey) && tour.pricePer === 'person' && !tour.minAge && !tour.childPrice;
}
