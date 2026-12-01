import { apiFetch } from './apiClient'
import {
    fromSpaceRequestDetails,
    type NewSpaceRequest,
    type SpaceRequestDetails,
    type StructuredRequestDetails
} from '../models/spaceRequest.ts'

export type {NewSpaceRequest, SpaceRequestDetails} from '../models/spaceRequest.ts'

export async function fetchRequest(requestId: string, signal?: AbortSignal): Promise<StructuredRequestDetails> {
    const response = await apiFetch('/api/requests/' + requestId, { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch request: ${response.status} ${response.statusText}`)
    }

    const json = await response.json() as SpaceRequestDetails
    return fromSpaceRequestDetails(json)
}

// TODO maybe return the created space request id?
export async function submitNewRequest(request : NewSpaceRequest, signal? : AbortSignal) : Promise<void> {
    const response = await apiFetch('/api/request/new', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(request),
        signal
    })

    if (!response.ok) {
        throw new Error(`Failed to submit request: ${response.status} ${response.statusText}`)
    }
}