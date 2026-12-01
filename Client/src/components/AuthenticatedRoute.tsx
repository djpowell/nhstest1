import { Alert, CircularProgress } from '@mui/material'
import { type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { type User } from '../api/user'
import { useSession } from '../auth/SessionContext'

export default function AuthenticatedRoute({ children }: { children: (user: User) => ReactNode }) {
    const { session } = useSession()
    const location = useLocation()

    switch (session.status) {
        case 'loading':
            return <CircularProgress aria-label="Checking session" />
        case 'signedOut':
            return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}${location.hash}` }} replace />
        case 'error':
            return <Alert severity="error">Could not check your session.</Alert>
        case 'signedIn':
            return children(session.user)
    }
}
