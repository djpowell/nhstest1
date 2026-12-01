// @vitest-environment jsdom

import {act, cleanup, fireEvent, render, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import dayjs from 'dayjs'
import {MemoryRouter, Route, Routes} from 'react-router'
import {decideRequest, fetchRequest, RequestDecisionError} from '../api/request.ts'
import type {User} from '../api/user.ts'
import type {StructuredRequestDetails} from '../models/spaceRequest.ts'
import RequestDetailsPage from './RequestDetailsPage.tsx'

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
    fetchRequestMock.mockResolvedValue(createRequest(1, 'Submitted'))
    decideRequestMock.mockResolvedValue(undefined)
})

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('RequestDetailsPage', () => {
    it('shows only the current status to a requester', async () => {
        fetchRequestMock.mockResolvedValueOnce(createRequest(2, 'Approved'))
        renderPage(requester)

        expect(await screen.findByRole('status')).toHaveTextContent('Accepted')
        expect(screen.queryByText('Requester')).not.toBeInTheDocument()
        expect(screen.queryByText('Budget Holder')).not.toBeInTheDocument()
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
        {statusId: 2, statusCaption: 'Approved', displayedStatus: 'Accepted'},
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

    it('reloads and displays the accepted status after a successful decision', async () => {
        fetchRequestMock
            .mockResolvedValueOnce(createRequest(1, 'Submitted'))
            .mockResolvedValueOnce(createRequest(2, 'Approved'))
        renderPage(administrator)

        fireEvent.click(await screen.findByRole('button', {name: 'Accept'}))

        expect(decideRequestMock).toHaveBeenCalledWith('42', 'accept')
        expect(await screen.findByText('Accepted')).toBeInTheDocument()
        expect(screen.queryByRole('button', {name: 'Accept'})).not.toBeInTheDocument()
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
        expect(await screen.findByText('Accepted')).toBeInTheDocument()
    })
})