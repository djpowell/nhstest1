import { Route, Routes } from 'react-router'
import AppLayout from './components/AppLayout'
import LaunchPage from './pages/LaunchPage'
import LoginPage from './pages/LoginPage'
import RequestsPage from './pages/RequestsPage'
import NewRequestPage from './pages/NewRequestPage'
import RequestDetailsPage from './pages/RequestDetailsPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
    return (
        <Routes>
            <Route element={<AppLayout />}>
                <Route index element={<LaunchPage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="requests" element={<RequestsPage />} />
                <Route path="requests/new" element={<NewRequestPage />} />
                <Route path="requests/:requestId" element={<RequestDetailsPage />} />
                <Route path="*" element={<NotFoundPage />} />
            </Route>
        </Routes>
    )
}
