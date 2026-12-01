import { Route, Routes } from 'react-router'
import AuthenticatedRoute from './components/AuthenticatedRoute'
import AppLayout from './components/AppLayout'
import LaunchPage from './pages/LaunchPage'
import LoginPage from './pages/LoginPage'
import RequestsPage from './pages/RequestsPage'
import NewRequestPage from './pages/NewRequestPage'
import RequestDetailsPage from './pages/RequestDetailsPage'
import NotFoundPage from './pages/NotFoundPage'
import { SessionProvider } from './auth/SessionContext'

export default function App() {
    return (
        <SessionProvider>
            <Routes>
                <Route element={<AppLayout />}>
                    <Route index element={<LaunchPage />} />
                    <Route path="login" element={<LoginPage />} />
                    <Route path="requests" element={<AuthenticatedRoute>{() => <RequestsPage />}</AuthenticatedRoute>} />
                    <Route path="requests/new" element={<AuthenticatedRoute>{user => <NewRequestPage user={user} />}</AuthenticatedRoute>} />
                    <Route path="requests/:requestId" element={<AuthenticatedRoute>{() => <RequestDetailsPage />}</AuthenticatedRoute>} />
                    <Route path="*" element={<NotFoundPage />} />
                </Route>
            </Routes>
        </SessionProvider>
    )
}
