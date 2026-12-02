import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchRequests } from './requests'
import type {SpaceRequestDetails} from '../models/spaceRequest.ts'

const request: SpaceRequestDetails = {
    spaceRequestId: 1,
    buildingId: 5,
    buildingName: 'Building 5',
    siteId: 4,
    siteName: 'North Site',
    regionId: 3,
    regionName: 'North Region',
    statusId: 2,
    statusCaption: 'Approved',
    budgetHolderEmail: 'holder@example.com',
    budgetHolderName: 'Budget Holder',
    costCode: 'CC-123',
    couchRequired: true,
    sinkRequired: false,
    requestApprovedTime: '2025-01-03T04:05:06.1234567+02:00',
    requestCreatedTime: '2025-01-01T10:11:12.9876543Z',
    requestedStartTime: '2025-02-01T09:30:00.0012345',
    requestedEndTime: '2025-02-01T10:45:00.9999999-05:00',
    userId: 8,
    name: 'Requester',
    email: 'requester@example.com',
    roleId: 6,
    roleCaption: 'Administrator',
    additionalRequirements: null
}

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('fetchRequests', () => {
    it.each([
        ['submitted', 'mine'], ['decided', 'mine'], ['submitted', 'all'], ['decided', 'all']
    ] as const)('sends the %s status and %s scope', async (status, scope) => {
        const fetchMock = vi.fn().mockResolvedValue({ok: true, json: vi.fn().mockResolvedValue([])})
        vi.stubGlobal('fetch', fetchMock)

        await fetchRequests(undefined, status, scope)

        expect(fetchMock).toHaveBeenCalledWith(`/api/requests?scope=${scope}&status=${status}`, expect.anything())
    })
    it('converts complete API responses into structured requests', async () => {
        const json = vi.fn().mockResolvedValue([request])
        const fetchMock = vi.fn().mockResolvedValue({ ok: true, json })
        vi.stubGlobal('fetch', fetchMock)

        const requests = await fetchRequests()

        expect(requests).toHaveLength(1)
        expect(requests[0]).toMatchObject({
            spaceRequestId: 1,
            user: {
                userId: 8,
                name: 'Requester',
                role: 'Administrator',
                roleId: 6
            },
            requestDates: {
                startDate: expect.objectContaining({$d: expect.any(Date)}),
                endDate: expect.objectContaining({$d: expect.any(Date)})
            },
            location: {
                buildingId: 5,
                buildingName: 'Building 5'
            },
            adminDetails: {
                costCode: 'CC-123',
                budgetHolderName: 'Budget Holder',
                budgetHolderEmail: 'holder@example.com'
            },
            requirements: {
                additionalRequirements: null
            },
            approvalDetails: {
                statusId: 2,
                statusCaption: 'Approved',
                requestApprovedTime: expect.objectContaining({$d: expect.any(Date)})
            }
        })
        expect(requests[0].requestCreatedTime.isValid()).toBe(true)
        expect(requests[0].requestDates.startDate.isValid()).toBe(true)

        expect(fetchMock).toHaveBeenCalledWith('/api/requests', {
            signal: undefined,
            credentials: 'same-origin',
            headers: new Headers(),
        })
    })

    it('throws when the API responds unsuccessfully', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: false,
            status: 500,
            statusText: 'Internal Server Error',
        })
        vi.stubGlobal('fetch', fetchMock)

        await expect(fetchRequests()).rejects.toThrow('Failed to fetch requests: 500 Internal Server Error')
    })

    it('propagates network errors', async () => {
        const networkError = new Error('Network unavailable')
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(networkError))

        await expect(fetchRequests()).rejects.toBe(networkError)
    })

    it('forwards an abort signal', async () => {
        const signal = new AbortController().signal
        const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: vi.fn().mockResolvedValue([]) })
        vi.stubGlobal('fetch', fetchMock)

        await fetchRequests(signal)

        expect(fetchMock).toHaveBeenCalledWith('/api/requests', {
            signal,
            credentials: 'same-origin',
            headers: new Headers(),
        })
    })
})