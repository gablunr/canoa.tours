import { routes } from '../site/routes';

export const islandGuideSlug = 'isla-saona-o-isla-catalina';
export const islandGuideHref = `${routes.guides}/${islandGuideSlug}`;
export const islandGuideDate = new Date('2026-12-30T19:47:38Z');

export const islandItineraryLinks: Partial<Record<string, string>> = {
	'isla-saona/vip-4-playas': '¿Tres playas en Saona o snorkel en Catalina?',
	'isla-saona/first-class': 'Compara Saona First Class con el snorkel en Isla Catalina',
	'isla-saona/catamaran': 'Compara el precio de Saona en catamarán con el de Catalina',
	'isla-catalina/snorkel': 'La piscina natural de Saona y el arrecife de Catalina, ¿qué cambia?',
	'isla-catalina/buceo': '¿Saona o Catalina si solo uno de los dos quiere bucear?',
};

export const islandGuideTitle = '¿Isla Saona o Isla Catalina? Cuál elegir desde Punta Cana';
export const islandGuideReadingMinutes = 10;
