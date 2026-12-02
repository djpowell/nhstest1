import { apiFetch } from './apiClient'
import {fromSpaceRequestDetails, type SpaceRequestDetails, type StructuredRequestDetails} from '../models/spaceRequest.ts'

export type RequestListStatus = 'all' | 'submitted' | 'decided'

export async function fetchRequests(signal?: AbortSignal, status: RequestListStatus = 'all', scope: 'mine' | 'all' = 'mine'): Promise<StructuredRequestDetails[]> {
    const query = status === 'all' ? '' : `?scope=${scope}&status=${status}`
    const response = await apiFetch(`/api/requests${query}`, { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch requests: ${response.status} ${response.statusText}`)
    }

    const json = await response.json() as SpaceRequestDetails[]
    return json.map(fromSpaceRequestDetails)
}