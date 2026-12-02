// @vitest-environment jsdom

import {cleanup, fireEvent, render, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {MemoryRouter, Route, Routes} from 'react-router'
import {useSession, type SessionState} from '../auth/SessionContext'
import AppLayout from './AppLayout'

vi.mock('../auth/SessionContext', () => ({useSession: vi.fn()}))

const user = {
    userId: 1,
    name: 'Test User',
    role: 'Administrator',
    roleId: 2,
    email: 'test@example.com',
}
const signOut = vi.fn(async () => undefined)
const useSessionMock = vi.mocked(useSession)

function renderLayout(session: SessionState, path = '/') {
    useSessionMock.mockReturnValue({
        session,
        signIn: vi.fn(async () => user),
        signOut,
    })

    return render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route element={<AppLayout />}>
                    <Route index element={<div>Home</div>} />
                    <Route path="login" element={<div>Login page</div>} />
                </Route>
            </Routes>
        </MemoryRouter>
    )
}

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('AppLayout', () => {
    it('hides the navigation bar on the login page', () => {
        renderLayout({status: 'signedOut'}, '/login')

        expect(screen.getByText('Login page')).toBeInTheDocument()
        expect(screen.getByText('MPFT Clinic Space')).toBeInTheDocument()
        expect(screen.queryByRole('navigation', {name: 'Main navigation'})).not.toBeInTheDocument()
    })
    it.each([
        ['Administrator', 'Administer Clinical Space Request Approvals'],
        ['Requester', 'Request Clinical Spaces'],
    ])('shows the banner label for %s', (role, label) => {
        renderLayout({status: 'signedIn', user: {...user, role}})

        expect(screen.getByText(label)).toBeInTheDocument()
        expect(screen.getByText('Test User')).toBeInTheDocument()
        expect(screen.getByText(`Role: ${role}`)).toBeInTheDocument()
    })

    it('shows the login link when signed out', () => {
        renderLayout({status: 'signedOut'})

        expect(screen.getByRole('link', {name: 'Login'})).toBeInTheDocument()
        expect(screen.queryByRole('link', {name: 'New request'})).not.toBeInTheDocument()
        expect(screen.queryByText('Test User')).not.toBeInTheDocument()
        expect(screen.queryByText('Administer Clinical Space Request Approvals')).not.toBeInTheDocument()
        expect(screen.queryByText('Request Clinical Spaces')).not.toBeInTheDocument()
    })

    it('shows the new request link to requesters', () => {
        renderLayout({status: 'signedIn', user: {...user, role: 'Requester'}})

        expect(screen.getByRole('link', {name: 'New request'})).toBeInTheDocument()
    })

    it('signs out and navigates to the login page', async () => {
        renderLayout({status: 'signedIn', user})

        fireEvent.click(screen.getByRole('button', {name: 'Sign out'}))

        expect(await screen.findByText('Login page')).toBeInTheDocument()
        expect(signOut).toHaveBeenCalledOnce()
    })
})