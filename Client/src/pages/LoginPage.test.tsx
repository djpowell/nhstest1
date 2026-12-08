// @vitest-environment jsdom

import {cleanup, fireEvent, render, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import userEvent from '@testing-library/user-event'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {MemoryRouter, Route, Routes} from 'react-router'
import {useSession} from '../auth/SessionContext'
import LoginPage from './LoginPage'

vi.mock('../auth/SessionContext', () => ({useSession: vi.fn()}))

const user = {userId: 1, name: 'Test User', role: 'Requester', roleId: 1, email: 'test@example.com'}
const signIn = vi.fn(async () => user)

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('LoginPage navigation', () => {
    it('limits email to 100 characters without limiting password input', async () => {
        vi.mocked(useSession).mockReturnValue({
            session: {status: 'signedOut'},
            signIn,
            signOut: vi.fn(),
        })
        render(<MemoryRouter><LoginPage /></MemoryRouter>)
        const email = screen.getByLabelText(/Email/)
        const password = screen.getByLabelText(/Password/)

        expect(email).toHaveAttribute('maxlength', '100')
        expect(password).not.toHaveAttribute('maxlength')

        const user = userEvent.setup()
        fireEvent.change(email, {target: {value: 'e'.repeat(99)}})
        await user.type(email, 'ee')
        await user.type(password, 'password')

        expect(email).toHaveValue('e'.repeat(100))
        expect(password).toHaveValue('password')
    })

    it.each(['signedOut', 'signedIn'] as const)('goes home for %s even with a return path', async status => {
        vi.mocked(useSession).mockReturnValue({
            session: status === 'signedIn' ? {status, user} : {status},
            signIn,
            signOut: vi.fn(),
        })
        render(<MemoryRouter initialEntries={[{pathname: '/login', state: {from: '/requests/new'}}]}>
            <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/" element={<div>Home page</div>} />
                <Route path="/requests/new" element={<div>New request page</div>} />
            </Routes>
        </MemoryRouter>)

        if (status === 'signedOut') {
            fireEvent.change(screen.getByLabelText(/Email/), {target: {value: user.email}})
            fireEvent.change(screen.getByLabelText(/Password/), {target: {value: 'password'}})
            fireEvent.click(screen.getByRole('button', {name: 'Sign in'}))
        }

        expect(await screen.findByText('Home page')).toBeInTheDocument()
    })
})