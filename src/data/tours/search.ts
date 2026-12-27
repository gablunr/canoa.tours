import { formatPrice } from '../../lib/format';
import type { TourDetails } from './tours';

interface SearchCopy {
	title: string;
	heading: string;
	lead: string;
}

const copy: Record<string, SearchCopy> = {
	'samana/3-maravillas': {
		title: 'Samaná 3 Maravillas desde Punta Cana',
		heading: 'Samaná 3 Maravillas con Cayo Levantado y Montaña Redonda',
		lead: 'Cayo Levantado, Montaña Redonda y Playa Esmeralda o ballenas en temporada. Incluye recogida en Bávaro.',
	},
	'samana/cayo-levantado-el-limon': {
		title: 'Cayo Levantado y El Limón desde Punta Cana',
		heading: 'Cascada El Limón y Cayo Levantado desde Punta Cana',
		lead: 'Cruza la bahía desde Las Cañitas. Visita El Limón a pie o a caballo y báñate en Cayo Levantado.',
	},
	'fiesta/party-boat': {
		title: 'Party boat en Punta Cana con snorkel y barra libre',
		heading: 'Fiesta en barco con snorkel en Bávaro, Punta Cana',
		lead: 'Tres horas de fiesta en barco con música, snorkel y baño en la piscina natural de Bávaro.',
	},
	'fiesta/coco-bongo': {
		title: 'Coco Bongo Punta Cana con entrada y traslado',
		heading: 'Entrada a Coco Bongo Punta Cana con transporte',
		lead: 'Entrada Open Bar a Coco Bongo con espectáculo en pista, bebidas nacionales y traslado de ida y vuelta.',
	},
	'fiesta/imagine-cave': {
		title: 'Imagine Punta Cana · Discoteca en una cueva',
		heading: 'Entrada a la discoteca Imagine Cave en Punta Cana',
		lead: 'Baila los sábados en una cueva natural de Punta Cana con barra libre de bebidas nacionales.',
	},
	'isla-catalina/snorkel': {
		title: 'Snorkel en Isla Catalina desde Punta Cana',
		heading: 'Snorkel en El Acuario de Isla Catalina',
		lead: 'Snorkel en El Acuario con máscara, tubo y chaleco. Incluye buffet y tumbonas en Isla Catalina.',
	},
	'isla-catalina/buceo': {
		title: 'Buceo en Isla Catalina con o sin certificado',
		heading: 'Buceo en Isla Catalina para principiantes y certificados',
		lead: 'Dos inmersiones en El Muro y El Acuario. Bautismo por WhatsApp.',
	},
	'aventura/buggies': {
		title: 'Buggies en Punta Cana a playa Macao y cueva',
		heading: 'Buggies 4×4 a playa Macao desde Punta Cana',
		lead: 'Conduce por caminos de barro, prueba cacao y báñate en la cueva y en Macao.',
	},
	'aventura/buggies-predator': {
		title: 'Buggy Predator en Punta Cana y playa Macao',
		heading: 'Buggies Predator en Punta Cana',
		lead: 'Conduce un Predator de dos plazas por caminos de tierra, visita la Cueva Macao y báñate en la playa.',
	},
	'aventura/buggies-bayahibe': {
		title: 'Buggies y quads en Bayahíbe y Dominicus',
		heading: 'Buggies en Bayahíbe',
		lead: 'Elige buggy o quad para recorrer los cañaverales de Benerito. Recogida en Bayahíbe y Dominicus.',
	},
	'aventura/safari': {
		title: 'Safari en Punta Cana · Cacao, café y playa',
		heading: 'Safari de día completo desde Punta Cana',
		lead: 'Visita Higüey y Anamuya, prueba el cacao y báñate en playa Macao. Incluye almuerzo y recogida.',
	},
	'aventura/parasailing': {
		title: 'Parasailing en Punta Cana sobre playa Bávaro',
		heading: 'Parasailing en vuelo doble sobre playa Bávaro',
		lead: 'Vuela de 8 a 10 minutos sobre la costa de Punta Cana. Despegas y aterrizas en la lancha.',
	},
	'aventura/speed-boat': {
		title: 'Speed boat en Punta Cana · Lancha y snorkel',
		heading: 'Conduce una lancha rápida en Bávaro y haz snorkel',
		lead: 'Paseo en lancha para dos por la costa de Punta Cana con parada para hacer snorkel en el arrecife.',
	},
	'aventura/seaquarium': {
		title: 'Seaquarium Punta Cana · Caminata submarina',
		heading: 'Seaquarium en Punta Cana con caminata submarina',
		lead: 'Caminata submarina con casco, snorkel junto a un barco hundido y fiesta en catamarán.',
	},
};

export const searchCopy = (details: TourDetails) => copy[details.productKey];

export function searchDescription(details: TourDetails) {
	const editorial = searchCopy(details);
	if (!editorial) return;
	const fee = details.pickupFees.bavaro;
	const base = formatPrice(details.price);
	const pickupUnit = details.productKey === 'aventura/speed-boat' ? 'lancha' : 'persona';
	const prices = fee > 0
		? `${base} ${details.priceUnit} más ${formatPrice(fee)} por ${pickupUnit} desde Bávaro.`
		: `Desde ${base} ${details.priceUnit}.`;
	return `${editorial.lead} ${prices}`;
}
