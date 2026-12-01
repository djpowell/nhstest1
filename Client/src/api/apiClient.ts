import { SESSION_EXPIRED_EVENT } from '../auth/sessionEvents'

const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

export async function fetchAntiforgeryToken(): Promise<string> {
    const response = await fetch('/api/auth/antiforgery', { credentials: 'same-origin' })
    if (!response.ok) {
        throw new Error(`Failed to fetch antiforgery token: ${response.status} ${response.statusText}`)
    }

    const result = await response.json() as { requestToken: string }
    return result.requestToken
}

export async function apiFetch(
    input: RequestInfo | URL,
    init: RequestInit = {},
    options: { protectedRequest?: boolean } = {},
): Promise<Response> {
    const method = (init.method ?? 'GET').toUpperCase()
    const headers = new Headers(init.headers)

    if (unsafeMethods.has(method)) {
        headers.set('X-CSRF-TOKEN', await fetchAntiforgeryToken())
    }

    const response = await fetch(input, {
        ...init,
        credentials: init.credentials ?? 'same-origin',
        headers,
    })

    if (response.status === 401 && (options.protectedRequest ?? true) && typeof window !== 'undefined') {
        window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }

    return response
}