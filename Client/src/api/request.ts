import { apiFetch } from './apiClient'

// TODO replace with interface like fetch dto
// export interface SpaceRequest {
//     spaceRequestId: number
//     requesterUserId: number
//     costCode: string
//     budgetHolderName: string
//     budgetHolderEmail: string
//     buildingId: number
//     requestedStartTime: string
//     requestedEndTime: string
//     sinkRequired: boolean
//     couchRequired: boolean
//     statusId: number
//     requestCreatedTime: string | null // TODO not null for fetchRequest, null for createRequest
//     requestApprovedTime: string | null
//     additionalRequirements: string | null
// }

export interface SpaceRequestDetails {
    spaceRequestId: number
    buildingId: number
    buildingName: string
    siteId: number
    siteName: string
    regionId: number
    regionName: string
    statusId: number
    statusCaption: string
    budgetHolderEmail: string
    budgetHolderName: string
    costCode: string
    couchRequired: boolean
    sinkRequired: boolean
    requestApprovedTime: string | null  // TODO dates
    requestCreatedTime: string  // TODO dates
    requestedStartTime: string  // TODO dates
    requestedEndTime: string  // TODO dates
    userId: number
    name: string
    email: string
    roleId: number
    roleCaption: string
    additionalRequirements: string
}

export interface NewSpaceRequest {
    costCode: string
    budgetHolderName: string
    budgetHolderEmail: string
    buildingId: number
    requestedStartTime: string
    requestedEndTime: string
    sinkRequired: boolean
    couchRequired: boolean
    additionalRequirements: string | null // TODO is allowing null for these fields useful?
}

export async function fetchRequest(requestId: string, signal?: AbortSignal): Promise<SpaceRequestDetails> {
    const response = await apiFetch('/api/requests/' + requestId, { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch request: ${response.status} ${response.statusText}`)
    }

    return response.json() as Promise<SpaceRequestDetails>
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