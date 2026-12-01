import { apiFetch } from './apiClient'

export interface Building {
  buildingId: number;
  buildingName: string;
}

export async function fetchBuildings(regionId : number, siteId : number, signal?: AbortSignal): Promise<Building[]> {
    const response = await apiFetch('/api/locations/' + regionId + '/' + siteId, { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch buildings: ${response.status} ${response.statusText}`)
    }

    return response.json() as Promise<Building[]>
}