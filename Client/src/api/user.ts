export interface User {
  userId: number;
  userName: string;
  role: string;
  email: string;
}

export async function fetchUser(signal?: AbortSignal): Promise<User> {
    const response = await fetch('/api/auth/session', { signal })

    if (!response.ok) {
        throw new Error(`Failed to fetch user: ${response.status} ${response.statusText}`)
    }

    return response.json() as Promise<User>
}