import type { DestinationId } from './destinations';

export interface DeparturePort {
	destinationId: DestinationId;
	port: string;
	distanceKm?: number;
}

export const departurePorts = {
	saona: { destinationId: 'isla-saona', port: 'Bayahíbe', distanceKm: 80 },
	catalina: { destinationId: 'isla-catalina', port: 'Cumayasa' },
	samana: { destinationId: 'samana', port: 'Las Cañitas' },
} as const satisfies Record<string, DeparturePort>;

export const distanceLabel = (port: DeparturePort) => port.distanceKm === undefined ? 'distancia según el punto de salida' : `${port.distanceKm} km`;
