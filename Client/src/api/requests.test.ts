import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchRequests } from './requests'

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('fetchRequests', () => {
    it('returns requests from the API', async () => {
        const requests = [{ spaceRequestId: 1, costCode: 'ABC' }]
        const json = vi.fn().mockResolvedValue(requests)
        const fetchMock = vi.fn().mockResolvedValue({ ok: true, json })
        vi.stubGlobal('fetch', fetchMock)

        await expect(fetchRequests()).resolves.toEqual(requests)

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