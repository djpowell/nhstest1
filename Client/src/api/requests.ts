import { apiFetch } from './apiClient'
import type { SpaceRequestDetails } from './request.ts'

export async function fetchRequests(signal?: AbortSignal): Promise<SpaceRequestDetails[]> {
    const response = await apiFetch('/api/requests', { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch requests: ${response.status} ${response.statusText}`)
    }

    return response.json() as Promise<SpaceRequestDetails[]>
}