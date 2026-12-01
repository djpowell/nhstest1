import {afterEach, describe, expect, it, vi} from 'vitest'
import {fetchUser} from './user'

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('fetchUser', () => {
    it('returns the session role ID from the API', async () => {
        const user = {
            userId: 7,
            name: 'Administrator',
            role: 'Administrator',
            roleId: 2,
            email: 'admin@example.com'
        }
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            status: 200,
            json: vi.fn().mockResolvedValue(user)
        })
        vi.stubGlobal('fetch', fetchMock)

        await expect(fetchUser()).resolves.toEqual(user)
        expect(fetchMock).toHaveBeenCalledWith('/api/auth/session', {
            signal: undefined,
            credentials: 'same-origin'
        })
    })
})