import {afterEach, describe, expect, it, vi} from 'vitest'
import {decideRequest, fetchRequest} from './request.ts'
import type {SpaceRequestDetails} from '../models/spaceRequest.ts'

const request: SpaceRequestDetails = {
    spaceRequestId: 42,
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
    requestApprovedTime: null,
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

describe('fetchRequest', () => {
    it('converts a complete response into structured details', async () => {
        const json = vi.fn().mockResolvedValue(request)
        const fetchMock = vi.fn().mockResolvedValue({ok: true, json})
        vi.stubGlobal('fetch', fetchMock)

        const details = await fetchRequest('42')

        expect(details).toMatchObject({
            spaceRequestId: 42,
            user: {
                userId: 8,
                name: 'Requester',
                role: 'Administrator',
                roleId: 6
            },
            location: {
                buildingId: 5,
                buildingName: 'Building 5'
            },
            requirements: {
                additionalRequirements: null
            },
            approvalDetails: {
                statusId: 2,
                statusCaption: 'Approved',
                requestApprovedTime: null
            }
        })
        expect(details.requestCreatedTime.isValid()).toBe(true)
        expect(details.requestDates.startDate.isValid()).toBe(true)
        expect(fetchMock).toHaveBeenCalledWith('/api/requests/42', {
            signal: undefined,
            credentials: 'same-origin',
            headers: new Headers()
        })
    })

    it('throws when the API responds unsuccessfully', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
            ok: false,
            status: 404,
            statusText: 'Not Found'
        }))

        await expect(fetchRequest('42')).rejects.toThrow('Failed to fetch request: 404 Not Found')
    })

    it('forwards an abort signal', async () => {
        const signal = new AbortController().signal
        const fetchMock = vi.fn().mockResolvedValue({ok: true, json: vi.fn().mockResolvedValue(request)})
        vi.stubGlobal('fetch', fetchMock)

        await fetchRequest('42', signal)

        expect(fetchMock).toHaveBeenCalledWith('/api/requests/42', {
            signal,
            credentials: 'same-origin',
            headers: new Headers()
        })
    })

    it('propagates abort errors from the request', async () => {
        const abortError = new DOMException('Aborted', 'AbortError')
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError))

        await expect(fetchRequest('42', new AbortController().signal)).rejects.toBe(abortError)
    })
})

describe('decideRequest', () => {
    it('sends the decision with an antiforgery token', async () => {
        const fetchMock = vi.fn()
            .mockResolvedValueOnce({
                ok: true,
                json: vi.fn().mockResolvedValue({requestToken: 'csrf-token'})
            })
            .mockResolvedValueOnce({ok: true, status: 204, statusText: 'No Content'})
        vi.stubGlobal('fetch', fetchMock)

        await expect(decideRequest('42', 'accept')).resolves.toBeUndefined()

        expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/auth/antiforgery', {credentials: 'same-origin'})
        expect(fetchMock.mock.calls[1][0]).toBe('/api/requests/42/approval')
        const requestInit = fetchMock.mock.calls[1][1] as RequestInit
        expect(requestInit.method).toBe('POST')
        expect(JSON.parse(requestInit.body as string)).toEqual({decision: 'accept'})
        expect(new Headers(requestInit.headers).get('X-CSRF-TOKEN')).toBe('csrf-token')
    })
})