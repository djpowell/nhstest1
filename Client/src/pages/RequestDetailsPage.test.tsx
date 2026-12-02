// @vitest-environment jsdom

import {act, cleanup, fireEvent, render, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import dayjs from 'dayjs'
import {MemoryRouter, Route, Routes, useLocation} from 'react-router'
import {decideRequest, fetchRequest, RequestDecisionError} from '../api/request.ts'
import {fetchRequests} from '../api/requests.ts'
import type {User} from '../api/user.ts'
import type {StructuredRequestDetails} from '../models/spaceRequest.ts'
import RequestDetailsPage from './RequestDetailsPage.tsx'
import RequestsPage from './RequestsPage.tsx'

vi.mock('../api/requests.ts', () => ({fetchRequests: vi.fn().mockResolvedValue([])}))

vi.mock('../api/request.ts', async importOriginal => ({
    ...await importOriginal<typeof import('../api/request.ts')>(),
    decideRequest: vi.fn(),
    fetchRequest: vi.fn()
}))

const requester: User = {
    userId: 7,
    name: 'Requester',
    role: 'Requester',
    roleId: 1,
    email: 'requester@example.com'
}

const administrator: User = {
    userId: 9,
    name: 'Administrator',
    role: 'Administrator',
    roleId: 2,
    email: 'admin@example.com'
}

const fetchRequestMock = vi.mocked(fetchRequest)
const decideRequestMock = vi.mocked(decideRequest)

function createRequest(statusId: number, statusCaption: string): StructuredRequestDetails {
    return {
        spaceRequestId: 42,
        user: {
            userId: requester.userId,
            name: requester.name,
            email: requester.email,
            role: requester.role,
            roleId: requester.roleId
        },
        requestDates: {
            startDate: dayjs('2025-02-01T09:30:00'),
            endDate: dayjs('2025-02-01T10:30:00')
        },
        location: {
            regionId: 3,
            regionName: 'North Region',
            siteId: 4,
            siteName: 'North Site',
            buildingId: 5,
            buildingName: 'Building 5'
        },
        requirements: {
            couchRequired: true,
            sinkRequired: false,
            additionalRequirements: null
        },
        adminDetails: {
            costCode: 'CC-123',
            budgetHolderName: 'Budget Holder',
            budgetHolderEmail: 'holder@example.com'
        },
        requestCreatedTime: dayjs('2025-01-01T10:11:12'),
        approvalDetails: {
            statusId,
            statusCaption,
            requestApprovedTime: null
        }
    }
}

function renderPage(user: User) {
    return render(
        <MemoryRouter initialEntries={['/requests/42']}>
            <Routes>
                <Route path="/requests/:requestId" element={<RequestDetailsPage user={user}/>}/>
                <Route path="/requests" element={<h1>Requests list</h1>}/>
            </Routes>
        </MemoryRouter>
    )
}

beforeEach(() => {
    vi.mocked(fetchRequests).mockResolvedValue([])
    fetchRequestMock.mockResolvedValue(createRequest(1, 'Submitted'))
    decideRequestMock.mockResolvedValue(undefined)
})

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('RequestDetailsPage', () => {
    it.each(['/', '/requests', '/requests/pending', '/requests/processed'])('returns to the originating list at %s', async path => {
        vi.mocked(fetchRequests).mockResolvedValue([createRequest(1, 'Submitted')])
        function LocationDisplay() {
            const location = useLocation()
            return <div data-testid="location">{location.pathname + location.search + location.hash}</div>
        }
        const origin = `${path}?filter=test#list`
        render(<MemoryRouter initialEntries={[origin]}>
            <LocationDisplay/>
            <Routes>
                <Route path="/" element={<RequestsPage status="submitted"/>}/>
                <Route path="/requests" element={<RequestsPage/>}/>
                <Route path="/requests/pending" element={<RequestsPage status="submitted"/>}/>
                <Route path="/requests/processed" element={<RequestsPage status="decided"/>}/>
                <Route path="/requests/:requestId" element={<RequestDetailsPage user={requester}/>}/>
            </Routes>
        </MemoryRouter>)
        fireEvent.click(await screen.findByRole('link', {name: 'View'}))
        fireEvent.click(screen.getByRole('link', {name: 'Return to requests'}))
        expect(screen.getByTestId('location')).toHaveTextContent(origin)
    })

    it.each(['//example.com', '/requests/42', '/requests/pending-extra'])('falls back for an invalid return destination %s', origin => {
        render(<MemoryRouter initialEntries={[{pathname: '/requests/42', state: {returnTo: origin}}]}>
            <RequestDetailsPage user={requester}/>
        </MemoryRouter>)
        expect(screen.getByRole('link', {name: 'Return to requests'})).toHaveAttribute('href', '/requests')
    })
    it.each([
        {statusId: 1, statusCaption: 'Submitted', displayedStatus: 'Submitted'},
        {statusId: 2, statusCaption: 'Approved', displayedStatus: 'Approved'}
    ])('shows request details and $displayedStatus to a requester', async ({statusId, statusCaption, displayedStatus}) => {
        fetchRequestMock.mockResolvedValueOnce(createRequest(statusId, statusCaption))
        renderPage(requester)

        expect(await screen.findByRole('status')).toHaveTextContent(displayedStatus)
        expect(screen.getByText('Requested by')).toBeInTheDocument()
        expect(screen.getByText('Requester')).toBeInTheDocument()
        expect(screen.getByText('Budget Holder')).toBeInTheDocument()
        expect(screen.getByText('holder@example.com')).toBeInTheDocument()
        expect(screen.getByText('North Region')).toBeInTheDocument()
        expect(screen.getByText('North Site')).toBeInTheDocument()
        expect(screen.getByText('Building 5')).toBeInTheDocument()
        expect(screen.getByText('Request ID')).toBeInTheDocument()
        expect(screen.getByText('42')).toBeInTheDocument()
        expect(screen.getByText('Request Created Time')).toBeInTheDocument()
        expect(screen.getByText('Request Approved Time')).toBeInTheDocument()
        expect(screen.queryByRole('button', {name: 'Accept'})).not.toBeInTheDocument()
        expect(screen.queryByRole('button', {name: 'Reject'})).not.toBeInTheDocument()
    })

    it('shows request details and decision actions to an administrator for submitted requests', async () => {
        renderPage(administrator)

        expect(await screen.findByText('Budget Holder')).toBeInTheDocument()
        expect(screen.getByText('Submitted')).toBeInTheDocument()
        expect(screen.getByRole('button', {name: 'Accept'})).toBeEnabled()
        expect(screen.getByRole('button', {name: 'Reject'})).toBeEnabled()
    })

    it.each([
        {statusId: 2, statusCaption: 'Approved', displayedStatus: 'Approved'},
        {statusId: 3, statusCaption: 'Rejected', displayedStatus: 'Rejected'}
    ])('shows $displayedStatus without decision actions for an administrator', async ({statusId, statusCaption, displayedStatus}) => {
        fetchRequestMock.mockResolvedValueOnce(createRequest(statusId, statusCaption))
        renderPage(administrator)

        expect(await screen.findByText(displayedStatus)).toBeInTheDocument()
        expect(screen.queryByRole('button', {name: 'Accept'})).not.toBeInTheDocument()
        expect(screen.queryByRole('button', {name: 'Reject'})).not.toBeInTheDocument()
    })

    it('keeps the return link available while loading', () => {
        fetchRequestMock.mockImplementation(() => new Promise<StructuredRequestDetails>(() => {}))
        renderPage(administrator)

        expect(screen.getByText('Loading...')).toBeInTheDocument()
        fireEvent.click(screen.getByRole('link', {name: 'Return to requests'}))
        expect(screen.getByRole('heading', {name: 'Requests list'})).toBeInTheDocument()
    })

    it('keeps the return link available after a loading error', async () => {
        fetchRequestMock.mockRejectedValueOnce(new Error('Request unavailable'))
        renderPage(administrator)

        expect(await screen.findByRole('alert')).toHaveTextContent('Request unavailable')
        fireEvent.click(screen.getByRole('link', {name: 'Return to requests'}))
        expect(screen.getByRole('heading', {name: 'Requests list'})).toBeInTheDocument()
    })

    it.each([
        ['Accept', 'accept', '/requests/pending?filter=test', 'Outstanding Requests'],
        ['Reject', 'reject', '/requests/processed', 'Processed Requests'],
        ['Accept', 'accept', '/requests', 'Request History']
    ])('returns to %s origin after %s', async (button, decision, origin, heading) => {
        render(<MemoryRouter initialEntries={[{pathname: '/requests/42', state: {returnTo: origin}}]}>
            <Routes>
                <Route path="/requests/:requestId" element={<RequestDetailsPage user={administrator}/>}/>
                <Route path="/requests" element={<RequestsPage/>}/>
                <Route path="/requests/pending" element={<RequestsPage status="submitted" administrator/>}/>
                <Route path="/requests/processed" element={<RequestsPage status="decided" administrator/>}/>
            </Routes>
        </MemoryRouter>)
        fireEvent.click(await screen.findByRole('button', {name: button}))
        expect(decideRequestMock).toHaveBeenCalledWith('42', decision)
        expect(await screen.findByRole('heading', {name: heading})).toBeInTheDocument()
        expect(screen.getByRole('alert')).toHaveTextContent('Request processed - an email has been sent to requester@example.com')
    })

    it('shows an actionable error when a decision fails', async () => {
        decideRequestMock.mockRejectedValueOnce(new Error('Could not reject the request. Please try again.'))
        renderPage(administrator)

        fireEvent.click(await screen.findByRole('button', {name: 'Reject'}))

        expect(await screen.findByRole('alert')).toHaveTextContent('Please try again')
        expect(screen.getByRole('button', {name: 'Reject'})).toBeEnabled()
    })

    it('reloads the current status after a decision conflict', async () => {
        fetchRequestMock
            .mockResolvedValueOnce(createRequest(1, 'Submitted'))
            .mockResolvedValueOnce(createRequest(3, 'Rejected'))
        decideRequestMock.mockRejectedValueOnce(new RequestDecisionError(
            409,
            'This request has already been decided. Its current status is being refreshed.'
        ))
        renderPage(administrator)

        fireEvent.click(await screen.findByRole('button', {name: 'Accept'}))

        expect(await screen.findByText('Rejected')).toBeInTheDocument()
        expect(await screen.findByRole('alert')).toHaveTextContent('already been decided')
        expect(screen.queryByRole('button', {name: 'Accept'})).not.toBeInTheDocument()
    })

    it('disables both decisions while one is in flight and prevents duplicate submission', async () => {
        let finishDecision: (() => void) | undefined
        decideRequestMock.mockImplementation(() => new Promise<void>(resolve => {
            finishDecision = resolve
        }))
        fetchRequestMock
            .mockResolvedValueOnce(createRequest(1, 'Submitted'))
            .mockResolvedValueOnce(createRequest(2, 'Approved'))
        renderPage(administrator)

        const acceptButton = await screen.findByRole('button', {name: 'Accept'})
        fireEvent.click(acceptButton)

        expect(screen.getByRole('button', {name: 'Accept'})).toBeDisabled()
        expect(screen.getByRole('button', {name: 'Reject'})).toBeDisabled()
        fireEvent.click(screen.getByRole('button', {name: 'Accept'}))
        expect(decideRequestMock).toHaveBeenCalledOnce()

        await act(async () => finishDecision?.())
        expect(await screen.findByRole('heading', {name: 'Requests list'})).toBeInTheDocument()
    })
})