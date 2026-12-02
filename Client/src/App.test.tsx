// @vitest-environment jsdom

import {cleanup, fireEvent, render, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {MemoryRouter, useLocation} from 'react-router'
import type {ReactNode} from 'react'
import dayjs from 'dayjs'
import {useSession} from './auth/SessionContext'
import type {Location, RequestDates} from './models/spaceRequest'
import App from './App'
import {fetchRequests} from './api/requests'
import {submitNewRequest} from './api/request'

vi.mock('./auth/SessionContext', () => ({
    SessionProvider: ({children}: {children: ReactNode}) => children,
    useSession: vi.fn()
}))
vi.mock('./api/request.ts', () => ({submitNewRequest: vi.fn(), fetchRequest: vi.fn(() => Promise.reject(new Error('Not found')))}))
vi.mock('./api/requests', () => ({fetchRequests: vi.fn()}))
vi.mock('./components/requestform/SelectDates.tsx', () => ({
    default: ({onChange, onValidationError}: {
        onChange: (value: RequestDates) => void
        onValidationError?: (field: 'startDate' | 'endDate', hasError: boolean) => void
    }) => <>
        <button onClick={() => onChange({
            startDate: dayjs('2025-02-01T09:30:00'),
            endDate: dayjs('2025-02-01T10:30:00')
        })}>Set valid dates</button>
        <button onClick={() => onValidationError?.('endDate', true)}>Report picker error</button>
    </>
}))
vi.mock('./components/requestform/SelectLocation.tsx', () => ({
    default: ({onChange}: {onChange: (value: Location) => void}) => <button onClick={() => onChange({
        regionId: 3,
        regionName: 'North Region',
        siteId: 4,
        siteName: 'North Site',
        buildingId: 5,
        buildingName: 'Building 5'
    })}>Set valid location</button>
}))
vi.mock('./components/requestform/SelectRequirements.tsx', () => ({
    default: () => <div>Select requirements</div>
}))

const user = {
    userId: 1,
    name: 'Test User',
    role: 'Requester',
    roleId: 1,
    email: 'test@example.com',
}

const useSessionMock = vi.mocked(useSession)

beforeEach(() => {
    vi.mocked(fetchRequests).mockResolvedValue([])
    useSessionMock.mockReturnValue({
        session: {status: 'signedIn', user},
        signIn: vi.fn(async () => user),
        signOut: vi.fn(async () => undefined),
    })
})

describe('request list navigation', () => {
    it.each(['Requester', 'Administrator'])('orders request links for %s', role => {
        useSessionMock.mockReturnValue({
            session: {status: 'signedIn', user: {...user, role}},
            signIn: vi.fn(async () => user),
            signOut: vi.fn(async () => undefined),
        })
        render(<MemoryRouter initialEntries={['/requests']}><App /></MemoryRouter>)

        const links = screen.getAllByRole('link').map(link => link.getAttribute('href'))
        expect(links.slice(0, role === 'Requester' ? 4 : 3)).toEqual([
            ...(role === 'Requester' ? ['/requests/new'] : []),
            '/requests/pending', '/requests/processed', '/requests'
        ])
        const labels = role === 'Requester'
            ? ['My Pending Requests', 'My Processed Requests', 'My Requests']
            : ['Outstanding Requests', 'Processed Requests', 'Request History']
        labels.forEach(name => expect(screen.getByRole('link', {name})).toBeInTheDocument())
    })
    it('shows pending requests at the root URL', () => {
        render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>)

        expect(screen.getByRole('heading', {name: 'Pending Requests'})).toBeInTheDocument()
        expect(screen.getByRole('link', {name: 'My Pending Requests'})).toHaveAttribute('aria-current', 'page')
        expect(screen.queryByRole('link', {name: 'Launch'})).not.toBeInTheDocument()
        expect(fetchRequests).toHaveBeenCalledWith(expect.any(AbortSignal), 'submitted', 'mine')
    })
    it.each([
        ['/requests', 'My Requests'],
        ['/requests/pending', 'My Pending Requests'],
        ['/requests/processed', 'My Processed Requests'],
        ['/requests/new', 'New request'],
    ])('marks only %s as current', (path, name) => {
        render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
        expect(screen.getAllByRole('link', {current: 'page'})).toEqual([screen.getByRole('link', {name})])
    })

    it.each(['/requests/123', '/missing'])('does not select a request link on %s', path => {
        render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
        expect(screen.queryAllByRole('link', {current: 'page'})).toHaveLength(0)
    })

    it.each(['Requester', 'Administrator'])('loads the appropriate lists for %s', async role => {
        useSessionMock.mockReturnValue({
            session: {status: 'signedIn', user: {...user, role}},
            signIn: vi.fn(async () => user),
            signOut: vi.fn(async () => undefined),
        })
        render(<MemoryRouter initialEntries={['/requests']}><App /></MemoryRouter>)

        expect(screen.getByRole('heading', {name: 'Request History'})).toBeInTheDocument()
        expect(screen.getAllByRole('link', {current: 'page'})).toEqual([screen.getByRole('link', {name: role === 'Administrator' ? 'Request History' : 'My Requests'})])
        expect(fetchRequests).toHaveBeenCalledWith(expect.any(AbortSignal), 'all', 'mine')
        const pendingLabel = role === 'Administrator' ? 'Outstanding Requests' : 'Pending Requests'
        const pendingLink = role === 'Administrator' ? 'Outstanding Requests' : 'My Pending Requests'
        fireEvent.click(screen.getByRole('link', {name: pendingLink}))
        expect(await screen.findByRole('heading', {name: pendingLabel})).toBeInTheDocument()
        expect(screen.getAllByRole('link', {current: 'page'})).toEqual([screen.getByRole('link', {name: pendingLink})])
        expect(fetchRequests).toHaveBeenLastCalledWith(expect.any(AbortSignal), 'submitted', role === 'Administrator' ? 'all' : 'mine')
        const processedLink = role === 'Administrator' ? 'Processed Requests' : 'My Processed Requests'
        fireEvent.click(screen.getByRole('link', {name: processedLink}))
        expect(await screen.findByRole('heading', {name: 'Processed Requests'})).toBeInTheDocument()
        expect(screen.getAllByRole('link', {current: 'page'})).toEqual([screen.getByRole('link', {name: processedLink})])
        expect(fetchRequests).toHaveBeenLastCalledWith(expect.any(AbortSignal), 'decided', role === 'Administrator' ? 'all' : 'mine')
    })
})

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('new request navigation', () => {
    it('returns to the root with a confirmation after submission', async () => {
        vi.mocked(submitNewRequest).mockResolvedValueOnce(undefined)
        function CurrentPath() {
            return <div data-testid="path">{useLocation().pathname}</div>
        }
        render(<MemoryRouter initialEntries={['/requests/new']}><CurrentPath /><App /></MemoryRouter>)
        fireEvent.click(screen.getByRole('button', {name: 'Set valid dates'}))
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))
        fireEvent.click(screen.getByRole('button', {name: 'Set valid location'}))
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))
        fireEvent.change(screen.getByRole('textbox', {name: 'Cost Code'}), {target: {value: 'CC-123'}})
        fireEvent.change(screen.getByRole('textbox', {name: 'Budget Holder Name'}), {target: {value: 'Holder'}})
        fireEvent.change(screen.getByRole('textbox', {name: 'Budget Holder Email'}), {target: {value: 'holder@example.com'}})
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))
        fireEvent.click(screen.getByRole('checkbox', {name: 'I agree to the terms above'}))
        fireEvent.click(screen.getByRole('button', {name: 'Finish'}))

        expect((await screen.findByText('Your request has been submitted for approval')).closest('[role="alert"]')).toBeInTheDocument()
        expect(screen.getByTestId('path')).toHaveTextContent(/^\/$/)
        fireEvent.click(screen.getByRole('button', {name: 'Close'}))
        expect(screen.queryByText('Your request has been submitted for approval')).not.toBeInTheDocument()
    })
    it('denies the old User role access to the direct URL', () => {
        useSessionMock.mockReturnValue({
            session: {status: 'signedIn', user: {...user, role: 'User'}},
            signIn: vi.fn(async () => user),
            signOut: vi.fn(async () => undefined),
        })

        render(<MemoryRouter initialEntries={['/requests/new']}><App /></MemoryRouter>)

        expect(screen.queryByRole('link', {name: 'New request'})).not.toBeInTheDocument()
        expect(screen.queryAllByRole('link', {current: 'page'})).toHaveLength(0)
        expect(screen.getByText('Only requesters can create a new request.')).toBeInTheDocument()
    })
    it('does not show the link or form to administrators visiting the direct URL', () => {
        useSessionMock.mockReturnValue({
            session: {status: 'signedIn', user: {...user, role: 'Administrator'}},
            signIn: vi.fn(async () => user),
            signOut: vi.fn(async () => undefined),
        })

        render(<MemoryRouter initialEntries={['/requests/new']}><App /></MemoryRouter>)

        expect(screen.queryByRole('link', {name: 'New request'})).not.toBeInTheDocument()
        expect(screen.queryAllByRole('link', {current: 'page'})).toHaveLength(0)
        expect(screen.queryByRole('button', {name: 'Set valid dates'})).not.toBeInTheDocument()
        expect(screen.getByText('Only requesters can create a new request.')).toBeInTheDocument()
    })

    it('restarts the form when New request is clicked during the flow', () => {
        render(
            <MemoryRouter initialEntries={['/requests/new']}>
                <App />
            </MemoryRouter>
        )

        fireEvent.click(screen.getByRole('button', {name: 'Set valid dates'}))
        expect(screen.getByRole('button', {name: 'Next'})).toBeEnabled()

        fireEvent.click(screen.getByRole('link', {name: 'New request'}))

        expect(screen.getByRole('button', {name: 'Next'})).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Set valid dates'}))
        fireEvent.click(screen.getByRole('button', {name: 'Report picker error'}))
        expect(screen.getByRole('button', {name: 'Next'})).toBeDisabled()

        fireEvent.click(screen.getByRole('link', {name: 'New request'}))
        fireEvent.click(screen.getByRole('button', {name: 'Set valid dates'}))
        expect(screen.getByRole('button', {name: 'Next'})).toBeEnabled()

        fireEvent.click(screen.getByRole('button', {name: 'Next'}))
        fireEvent.click(screen.getByRole('button', {name: 'Set valid location'}))
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))
        expect(screen.getByText('Select requirements')).toBeInTheDocument()

        fireEvent.click(screen.getByRole('link', {name: 'New request'}))

        expect(screen.getByRole('button', {name: 'Set valid dates'})).toBeInTheDocument()
        expect(screen.queryByText('Select requirements')).not.toBeInTheDocument()
        expect(screen.getByRole('button', {name: 'Next'})).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Set valid dates'}))
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))
        expect(screen.getByRole('button', {name: 'Set valid location'})).toBeInTheDocument()
        expect(screen.getByRole('button', {name: 'Next'})).toBeDisabled()
    })
})