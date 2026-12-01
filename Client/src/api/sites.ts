import { apiFetch } from './apiClient'

export interface Site {
  siteId: number;
  siteName: string;
}

export async function fetchSites(regionId : number, signal?: AbortSignal): Promise<Site[]> {
    const response = await apiFetch('/api/locations/' + regionId, { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch sites: ${response.status} ${response.statusText}`)
    }

    return response.json() as Promise<Site[]>
}