import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchUser, loginUser, logoutUser, type User } from '../api/user'
import { SESSION_EXPIRED_EVENT } from './sessionEvents'

export type SessionState =
    | { status: 'loading' }
    | { status: 'signedOut' }
    | { status: 'error' }
    | { status: 'signedIn'; user: User }

interface SessionContextValue {
    session: SessionState
    signIn: (email: string, password: string) => Promise<User>
    signOut: () => Promise<void>
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<SessionState>({ status: 'loading' })

    useEffect(() => {
        const controller = new AbortController()
        const handleSessionExpired = () => setSession({ status: 'signedOut' })
        window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)

        fetchUser(controller.signal)
            .then(user => {
                if (!controller.signal.aborted) {
                    setSession(user ? { status: 'signedIn', user } : { status: 'signedOut' })
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) setSession({ status: 'error' })
            })

        return () => {
            controller.abort()
            window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
        }
    }, [])

    const signIn = useCallback(async (email: string, password: string) => {
        const user = await loginUser(email, password)
        setSession({ status: 'signedIn', user })
        return user
    }, [])

    const signOut = useCallback(async () => {
        await logoutUser()
        setSession({ status: 'signedOut' })
    }, [])

    const value = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut])

    return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
    const context = useContext(SessionContext)
    if (!context) {
        throw new Error('useSession must be used within a SessionProvider')
    }

    return context
}