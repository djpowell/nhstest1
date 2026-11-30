import { Alert, CircularProgress } from '@mui/material'
import { useEffect, useState, type ReactNode } from 'react'
import { Navigate } from 'react-router'
import { fetchUser, type User } from '../api/user'

type Session =
    | { status: 'loading' }
    | { status: 'signedOut' }
    | { status: 'error' }
    | { status: 'signedIn'; user: User }

export default function AuthenticatedRoute({ children }: { children: (user: User) => ReactNode }) {
    const [session, setSession] = useState<Session>({ status: 'loading' })

    useEffect(() => {
        const controller = new AbortController()

        fetchUser(controller.signal)
            .then(user => {
                if (controller.signal.aborted) return
                setSession(user ? { status: 'signedIn', user } : { status: 'signedOut' })
            })
            .catch(() => {
                if (!controller.signal.aborted) setSession({ status: 'error' })
            })

        return () => controller.abort()
    }, [])

    switch (session.status) {
        case 'loading':
            return <CircularProgress aria-label="Checking session" />
        case 'signedOut':
            return <Navigate to="/login" replace />
        case 'error':
            return <Alert severity="error">Could not check your session.</Alert>
        case 'signedIn':
            return children(session.user)
    }
}
