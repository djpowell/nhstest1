import type {SpaceRequest} from "./request.ts";

export async function fetchRequests(signal?: AbortSignal): Promise<SpaceRequest[]> {
    const response = await fetch('/api/requests', { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch requests: ${response.status} ${response.statusText}`)
    }

    return response.json() as Promise<SpaceRequest[]>
}