import type { ImageMetadata } from 'astro';
import { photos } from './island-photos';
import credits from '../../assets/images/tours/credits.json';
import whale from '../../assets/images/guias/ballena.jpg';
import lake from '../../assets/images/guias/azufre.jpg';
import cayo from '../../assets/images/tours/cayo.jpg';
import cave from '../../assets/images/tours/los-tres-ojos.jpg';
import cacao from '../../assets/images/tours/safari.jpg';
import boat from '../../assets/images/tours/party-boat.jpg';
import coco from '../../assets/images/tours/coco-bongo.jpg';
import macao from '../../assets/images/tours/buggies.jpg';
import parasailing from '../../assets/images/tours/parasailing.jpg';
import speed from '../../assets/images/tours/speed-boat.jpg';

export interface Photo {
	src: ImageMetadata;
	alt: string;
	creator: string;
	source: string;
	license: string;
	licenseUrl?: string;
}

export function island(photo: (typeof photos)[keyof typeof photos]): Photo {
	return {
		src: photo.src,
		alt: photo.alt,
		creator: photo.author,
		source: 'https://commons.wikimedia.org/wiki/File:' + photo.file,
		license: 'CC ' + photo.license.replace('/', ' ').toUpperCase(),
		licenseUrl: 'https://creativecommons.org/licenses/' + photo.license + '/',
	};
}

const shareAlike = { license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' };

export const articlePhotos: Partial<Record<string, { cover: Photo; photo: Photo; caption: string; after: number }>> = {
	'saona-vip-o-first-class': {
		cover: island(photos.arena),
		photo: island(photos.piscina),
		after: 0,
		caption: 'La piscina natural cuenta como una de las cuatro paradas de la VIP. Las otras tres son playas.',
	},
	'como-ir-a-isla-saona-desde-bayahibe': {
		cover: island(photos.bayahibe),
		photo: island(photos.costa),
		after: 1,
		caption: 'La costa de Saona queda al otro lado del trayecto en barco desde Bayahíbe.',
	},
	'la-pared-o-el-acuario-snorkel-isla-catalina': {
		cover: island(photos.catalina),
		photo: island(photos.casas),
		after: 1,
		caption: 'Tras la parada en el arrecife, la excursión continúa en la playa de Catalina.',
	},
	'temporada-de-ballenas-en-samana': {
		cover: { src: cayo, ...credits.cayo },
		photo: { src: whale, alt: 'Ballena jorobada en la bahía de Samaná', creator: 'Caballero1967', source: 'https://commons.wikimedia.org/wiki/File:Mother_Humpback_Whale_in_Saman%C3%A1_Bay,_Dominican_Republic.jpg', ...shareAlike },
		after: 0,
		caption: 'Una jorobada en la bahía de Samaná. A veces solo se distingue el lomo durante unos segundos.',
	},
	'que-ver-en-los-tres-ojos-desde-punta-cana': {
		cover: { src: cave, ...credits['los-tres-ojos'], alt: 'Escaleras y senderos en la cueva de Los Tres Ojos' },
		photo: { src: lake, alt: 'Lago de Azufre en Los Tres Ojos, Santo Domingo', creator: 'Danu Widjajanto', source: 'https://commons.wikimedia.org/wiki/File:Lago_de_Azufre_December_2020.jpg', ...shareAlike },
		after: 0,
		caption: 'El lago de Azufre es uno de los lagos subterráneos que puedes ver durante el recorrido.',
	},
	'safari-dominicano-o-buggies': {
		cover: { src: cacao, ...credits.safari },
		photo: { src: macao, ...credits.buggies },
		after: 0,
		caption: 'Si quieres acabar en el agua, busca la ruta de buggies que pasa por playa Macao.',
	},
	'coco-bongo-vs-imagine-vs-party-boat': {
		cover: { src: boat, ...credits['party-boat'] },
		photo: { src: coco, ...credits['coco-bongo'] },
		after: 0,
		caption: 'En Coco Bongo la pista de baile se convierte en escenario varias veces durante la noche.',
	},
	'speed-boat-vs-parasailing': {
		cover: { src: parasailing, ...credits.parasailing },
		photo: { src: speed, ...credits['speed-boat'] },
		after: 0,
		caption: 'En Speed Boat la experiencia se vive a ras del agua. Aclara quién quiere llevar el timón antes de reservar.',
	},
	'excursiones-con-ninos-en-punta-cana': {
		cover: island(photos.piscina),
		photo: island(photos.playa),
		after: 1,
		caption: 'La playa de Catalina llega después del snorkel. Cuenta también con el tiempo que los niños pasarán a bordo.',
	},
	'presupuesto-excursiones-punta-cana-en-pareja': {
		cover: island(photos.palmas),
		photo: island(photos.saona),
		after: 1,
		caption: 'Para calcular cuánto cuesta pasar el día en Saona, suma el traslado desde tu hotel a las dos plazas.',
	},
};
