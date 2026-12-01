import { apiFetch } from './apiClient'

export interface Region {
  regionId: number;
  regionName: string;
}

export async function fetchRegions(signal?: AbortSignal): Promise<Region[]> {
    const response = await apiFetch('/api/locations', { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch regions: ${response.status} ${response.statusText}`)
    }

    return response.json() as Promise<Region[]>
}