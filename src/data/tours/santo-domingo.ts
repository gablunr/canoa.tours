export const santoVipPassengers = 15;

export const usesAdultFareForChildren = (productKey: string) =>
	productKey === 'santo-domingo/clasica' || productKey === 'santo-domingo/vip';

export const santoFamilyFare = 'Desde los 3 años se paga la tarifa de adulto. Los menores de 3 años viajan gratis.';

export function bookingGroupLimit(productKey: string, catalogLimit: number | null) {
	return productKey === 'santo-domingo/vip' ? Math.min(catalogLimit ?? santoVipPassengers, santoVipPassengers) : catalogLimit;
}
