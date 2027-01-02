import { diveDescription } from './catalina';
import { formatPrice } from '../../lib/format';
import { bookingGroupLimit } from './santo-domingo';
import { scheduleWhen } from './schedule-text';
import type { TourDetails } from './tours';

interface SearchCopy {
	title: string;
	heading?: string;
	brandTitle?: boolean;
	description: string;
}

const monthDay = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', timeZone: 'UTC' });

export function searchCopy(details: TourDetails): SearchCopy | undefined {
	const base = formatPrice(details.price);
	const unit = `${base} ${details.priceUnit}`;
	const fee = details.pickupFees.bavaro;
	const bavaro = Number.isFinite(fee) ? formatPrice(details.price + fee) : undefined;
	const withPickup = (origin = '') => {
		const pickup = bavaro && fee > 0 ? ` o ${bavaro} con recogida en Bávaro` : '';
		return `${unit}${origin}${pickup}.`;
	};

	switch (details.productKey) {
		case 'isla-saona/first-class':
			return {
				title: `Isla Saona First Class desde ${base}`,
				description: `Zona reservada en el catamarán, tumbona en la playa y almuerzo en mesa. ${withPickup(' en Bayahíbe')}`,
			};
		case 'isla-saona/vip-4-playas':
			return {
				title: `Isla Saona VIP 4 Playas desde ${base}`,
				description: `Visita tres playas y la piscina natural en lancha rápida. Más de seis horas de playa. ${withPickup(' en Bayahíbe')}`,
			};
		case 'isla-saona/privada': {
			const pickup = fee === 0 ? 'Recogida incluida en Bávaro y Arena Gorda.'
				: fee > 0 ? `Desde Bávaro, suma ${formatPrice(fee)} por persona.` : 'Consulta la recogida según tu hotel.';
			return {
				title: 'Isla Saona en lancha privada',
				description: `${unit} con almuerzo. Sal de Bayahíbe y elige las playas con tu capitán. ${pickup}`,
			};
		}
		case 'isla-saona/catamaran':
			return {
				title: `Isla Saona en catamarán desde ${base}`,
				description: `Sal de Bayahíbe en catamarán, almuerza en la playa y vuelve en lancha con parada en la piscina natural. ${bavaro ? `Desde Bávaro son ${bavaro} por adulto con traslado.` : `Desde ${unit}.`}`,
			};
		case 'santo-domingo/vip':
			return {
				title: bavaro ? `Santo Domingo VIP desde Bávaro por ${bavaro}` : 'Santo Domingo VIP desde Punta Cana',
				brandTitle: false,
				description: `Viaja en minibús compartido de hasta ${bookingGroupLimit(details.productKey, details.maxGroupSize ?? null)} personas. Visita el Alcázar y la Catedral por dentro y almuerza en la Zona Colonial.`,
			};
		case 'samana/3-maravillas': {
			const dates = details.seasonal;
			if (dates?.featured) return {
				title: `Ballenas en Samaná ${dates.to.slice(0, 4)} desde Punta Cana`,
				heading: 'Samaná 3 Maravillas con avistamiento de ballenas',
				description: `${dates.label}, sal a buscar ballenas en lugar de ir a Playa Esmeralda. Incluye Cayo Levantado y Montaña Redonda. ${formatPrice(dates.adultPrice)} por adulto.`,
			};
			const season = dates
				? `Del ${monthDay.format(new Date(dates.from))} al ${monthDay.format(new Date(dates.to))}, la salida para buscar ballenas sustituye a Playa Esmeralda.`
				: `Disfruta de Playa Esmeralda. Desde ${unit}.`;
			return {
				title: 'Samaná 3 Maravillas desde Punta Cana',
				heading: 'Samaná 3 Maravillas con Cayo Levantado y Montaña Redonda',
				description: `Visita Cayo Levantado y Montaña Redonda. ${season}`,
			};
		}
		case 'samana/cayo-levantado-el-limon':
			return {
				title: 'Cayo Levantado y El Limón desde Punta Cana',
				heading: 'Cascada El Limón y Cayo Levantado desde Punta Cana',
				description: `Llega a la cascada El Limón a pie o a caballo y báñate en Cayo Levantado. ${withPickup(fee > 0 ? ' sin traslado' : '')}`,
			};
		case 'fiesta/party-boat':
			return {
				title: 'Party boat en Punta Cana con barra libre',
				heading: 'Fiesta en barco con snorkel en Bávaro, Punta Cana',
				description: `${details.durationHours} horas de fiesta en barco con snorkel y baño en la piscina natural de Bávaro. ${withPickup()}`,
			};
		case 'aventura/safari':
			return {
				title: 'Safari desde Punta Cana a Higüey y Macao',
				heading: 'Safari de día completo desde Punta Cana',
				description: `Recorre Higüey y Anamuya en camión panorámico, prueba café y cacao y báñate en Macao. Desde ${unit} con almuerzo dominicano.`,
			};
		case 'santo-domingo/clasica':
			return {
				title: bavaro ? `Santo Domingo Clásica desde Bávaro por ${bavaro}` : 'Santo Domingo Clásica desde Punta Cana',
				brandTitle: false,
				description: 'Visita Los Tres Ojos y recorre la Zona Colonial con guía. Incluye buffet dominicano. Verás el Alcázar y la Catedral por fuera.',
			};
		case 'fiesta/coco-bongo':
			return {
				title: `Entrada a Coco Bongo Punta Cana desde ${base}`,
				heading: 'Entrada a Coco Bongo Punta Cana con transporte',
				description: `Ve el espectáculo desde la pista con barra libre de bebidas nacionales. ${fee === 0 ? 'La entrada Open Bar incluye traslado de ida y vuelta desde Bávaro.' : withPickup()}`,
			};
		case 'fiesta/imagine-cave':
			return {
				title: 'Discoteca Imagine Cave en Punta Cana',
				heading: 'Entrada a la discoteca Imagine Cave en Punta Cana',
				description: `Baila ${scheduleWhen(details.days)} en una cueva natural con barra libre de bebidas nacionales. ${withPickup()}`,
			};
		case 'isla-catalina/snorkel':
			return {
				title: 'Snorkel en Isla Catalina desde Punta Cana',
				heading: 'Snorkel en El Acuario de Isla Catalina',
				description: `La única parada de snorkel es en El Acuario y dura hora y media. ${withPickup(' en Cumayasa')} Incluye equipo y buffet.`,
			};
		case 'isla-catalina/buceo':
			return {
				title: 'Buceo en Isla Catalina con o sin certificado',
				heading: 'Buceo en Isla Catalina para principiantes y certificados',
				description: diveDescription(details),
			};
		case 'aventura/buggies':
			return {
				title: 'Buggies 4×4 en Punta Cana y playa Macao',
				heading: 'Buggies 4×4 a playa Macao desde Punta Cana',
				description: `Desde ${unit}. Conduce por caminos de tierra, prueba el café del rancho y báñate en un cenote y en playa Macao.`,
			};
		case 'aventura/buggies-predator':
			return {
				title: `Buggy Predator en Punta Cana desde ${base}`,
				heading: 'Buggies Predator en Punta Cana',
				description: `El Predator tiene más potencia que el 4×4. Conduce hasta la Cueva Macao y la playa en una excursión de ${details.durationHours} horas. Desde ${unit}.`,
			};
		case 'aventura/buggies-bayahibe':
			return {
				title: 'Buggies y quads en Bayahíbe y Dominicus',
				heading: 'Buggies en Bayahíbe',
				description: `Recorre los cañaverales de Benerito con recogida en Bayahíbe o Dominicus. Desde ${unit}. Solo el quad llega al río Chavón.`,
			};
		case 'aventura/parasailing':
			return {
				title: 'Parasailing en Punta Cana sobre Bávaro',
				heading: 'Parasailing en vuelo doble sobre playa Bávaro',
				description: `Vuela de 8 a 10 minutos sobre playa Bávaro. ${withPickup()}`,
			};
		case 'aventura/speed-boat':
			return {
				title: 'Speed boat en Punta Cana con snorkel',
				heading: 'Conduce una lancha rápida en Bávaro y haz snorkel',
				description: `Conduce una lancha para dos durante unos 40 minutos y haz snorkel en el arrecife. ${withPickup()}`,
			};
		case 'aventura/seaquarium':
			return {
				title: 'Seaquarium Punta Cana con caminata submarina',
				brandTitle: false,
				heading: 'Seaquarium en Punta Cana con caminata submarina',
				description: `Camina bajo el agua con un casco de aire y haz snorkel junto a un barco hundido. Desde ${unit} con catamarán${fee === 0 ? ' y recogida en Bávaro' : ''}.`,
			};
	}
}

export const searchDescription = (details: TourDetails) => searchCopy(details)?.description;
