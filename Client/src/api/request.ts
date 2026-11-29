export interface SpaceRequest {
    spaceRequestId: number
    requesterUserId: number
    costCode: string
    budgetHolderName: string
    budgetHolderEmail: string
    buildingId: number
    requestedStartTime: string
    requestedEndTime: string
    sinkRequired: boolean
    couchRequired: boolean
    statusId: number
    requestCreatedTime: string
    requestApprovedTime: string | null
    additionalRequirements: string | null
}

export async function fetchRequest(requestId : string, signal?: AbortSignal): Promise<SpaceRequest> {
    const response = await fetch('/api/requests/' + requestId, { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch request: ${response.status} ${response.statusText}`)
    }

    return response.json() as Promise<SpaceRequest>
}