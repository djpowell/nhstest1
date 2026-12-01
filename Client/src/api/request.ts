import { apiFetch } from './apiClient'
import {
    fromSpaceRequestDetails,
    type NewSpaceRequest,
    type SpaceRequestDetails,
    type StructuredRequestDetails
} from '../models/spaceRequest.ts'

export type {NewSpaceRequest, SpaceRequestDetails} from '../models/spaceRequest.ts'

export type RequestDecision = 'accept' | 'reject'

export class RequestDecisionError extends Error {
    readonly status: number

    constructor(status: number, message: string) {
        super(message)
        this.status = status
        this.name = 'RequestDecisionError'
    }
}

export async function fetchRequest(requestId: string, signal?: AbortSignal): Promise<StructuredRequestDetails> {
    const response = await apiFetch('/api/requests/' + requestId, { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch request: ${response.status} ${response.statusText}`)
    }

    const json = await response.json() as SpaceRequestDetails
    return fromSpaceRequestDetails(json)
}

export async function decideRequest(requestId: string, decision: RequestDecision): Promise<void> {
    const response = await apiFetch(`/api/requests/${requestId}/approval`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({decision})
    })

    if (!response.ok) {
        const messages: Record<number, string> = {
            400: 'The decision was invalid. Refresh the request and try again.',
            401: 'Your session has expired. Sign in again to decide this request.',
            403: 'You are not authorized to decide this request.',
            404: 'This request no longer exists.',
            409: 'This request has already been decided. Its current status is being refreshed.',
            500: 'The request could not be updated because its status configuration is invalid. Contact support.'
        }
        throw new RequestDecisionError(
            response.status,
            messages[response.status] ?? `Failed to ${decision} the request (HTTP ${response.status}). Please try again.`
        )
    }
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