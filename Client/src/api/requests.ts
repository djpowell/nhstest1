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

export async function fetchRequests(signal?: AbortSignal): Promise<SpaceRequest[]> {
    const response = await fetch('/api/requests', { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch requests: ${response.status} ${response.statusText}`)
    }

    return response.json() as Promise<SpaceRequest[]>
}