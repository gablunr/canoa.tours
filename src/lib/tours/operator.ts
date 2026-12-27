export function balanceDue(key: string) {
	if (key === 'aventura/seaquarium') return 'el día anterior a la excursión';
	if (key === 'samana/3-maravillas' || key === 'aventura/parasailing') return 'en efectivo el día de la excursión';
	if (key === 'fiesta/coco-bongo') return 'en la entrada de Coco Bongo';
	return 'el día de la excursión';
}
