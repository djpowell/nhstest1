import { apiFetch } from './apiClient'
import {fromSpaceRequestDetails, type SpaceRequestDetails, type StructuredRequestDetails} from '../models/spaceRequest.ts'

export async function fetchRequests(signal?: AbortSignal): Promise<StructuredRequestDetails[]> {
    const response = await apiFetch('/api/requests', { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch requests: ${response.status} ${response.statusText}`)
    }

    const json = await response.json() as SpaceRequestDetails[]
    return json.map(fromSpaceRequestDetails)
}