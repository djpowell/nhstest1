import { apiFetch } from './apiClient'

export { fetchAntiforgeryToken } from './apiClient'

export interface User {
  userId: number;
  name: string;
  role: string;
  roleId: number;
  email: string;
}

export class LoginRequestError extends Error {
    readonly status: number

    constructor(status: number) {
        super(status === 401 ? 'Invalid email or password.' : 'Too many sign-in attempts. Try again shortly.')
        this.status = status
        this.name = 'LoginRequestError'
    }
}

export async function fetchUser(signal?: AbortSignal): Promise<User | null> {
    const response = await fetch('/api/auth/session', { signal, credentials: 'same-origin' })

    if (response.status === 401) return null

    if (!response.ok) {
        throw new Error(`Failed to fetch user: ${response.status} ${response.statusText}`)
    }

    return response.json() as Promise<User>
}

export async function loginUser(email: string, password: string): Promise<User> {
    const response = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    }, { protectedRequest: false })

    if (response.status === 401 || response.status === 429) {
        throw new LoginRequestError(response.status)
    }

    if (!response.ok) {
        throw new Error(`Failed to sign in: ${response.status} ${response.statusText}`)
    }

    return response.json() as Promise<User>
}

export async function logoutUser(): Promise<void> {
    const response = await apiFetch('/api/auth/logout', {
        method: 'POST',
    }, { protectedRequest: false })

    if (!response.ok) {
        throw new Error(`Failed to sign out: ${response.status} ${response.statusText}`)
    }
}