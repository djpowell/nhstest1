import { Route, Routes, useLocation } from 'react-router'
import { Alert } from '@mui/material'
import AuthenticatedRoute from './components/AuthenticatedRoute'
import AppLayout from './components/AppLayout'
import LoginPage from './pages/LoginPage'
import RequestsPage from './pages/RequestsPage'
import NewRequestPage from './pages/NewRequestPage'
import RequestDetailsPage from './pages/RequestDetailsPage'
import NotFoundPage from './pages/NotFoundPage'
import { SessionProvider } from './auth/SessionContext'

function NewRequestRoute() {
    const location = useLocation()

    return <AuthenticatedRoute>{user => user.role === 'Requester'
        ? <NewRequestPage key={location.key} user={user} />
        : <Alert severity="error">Only requesters can create a new request.</Alert>}</AuthenticatedRoute>
}

export default function App() {
    return (
        <SessionProvider>
            <Routes>
                <Route element={<AppLayout />}>
                    <Route index element={<AuthenticatedRoute>{user => <RequestsPage key="pending" status="submitted" administrator={user.role === 'Administrator'} />}</AuthenticatedRoute>} />
                    <Route path="login" element={<LoginPage />} />
                    <Route path="requests" element={<AuthenticatedRoute>{() => <RequestsPage />}</AuthenticatedRoute>} />
                    <Route path="requests/pending" element={<AuthenticatedRoute>{user => <RequestsPage key="pending" status="submitted" administrator={user.role === 'Administrator'} />}</AuthenticatedRoute>} />
                    <Route path="requests/processed" element={<AuthenticatedRoute>{user => <RequestsPage key="processed" status="decided" administrator={user.role === 'Administrator'} />}</AuthenticatedRoute>} />
                    <Route path="requests/new" element={<NewRequestRoute />} />
                    <Route path="requests/:requestId" element={<AuthenticatedRoute>{user => <RequestDetailsPage user={user} />}</AuthenticatedRoute>} />
                    <Route path="*" element={<NotFoundPage />} />
                </Route>
            </Routes>
        </SessionProvider>
    )
}
