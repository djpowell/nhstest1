// @vitest-environment jsdom

import {cleanup, fireEvent, render, screen, within} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import dayjs from 'dayjs'
import {MemoryRouter, Route, Routes, useLocation, useParams} from 'react-router'
import {fetchRequests} from '../api/requests.ts'
import RequestsPage from './RequestsPage.tsx'
import type {StructuredRequestDetails} from '../models/spaceRequest.ts'

vi.mock('../api/requests.ts', () => ({fetchRequests: vi.fn()}))

const request: StructuredRequestDetails = {
    spaceRequestId: 1,
    user: {
        userId: 8,
        name: 'Requester',
        email: 'requester@example.com',
        role: 'Administrator',
        roleId: 6
    },
    requestDates: {
        startDate: dayjs('2025-02-01T09:30:00'),
        endDate: dayjs('2025-02-01T10:45:00')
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
        statusId: 2,
        statusCaption: 'Approved',
        requestApprovedTime: null
    }
}

const fetchRequestsMock = vi.mocked(fetchRequests)

beforeEach(() => {
    fetchRequestsMock.mockResolvedValue([request])
})

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

describe('RequestsPage', () => {
    it('dismisses the success alert without changing the list URL', async () => {
        function LocationDisplay() {
            const location = useLocation()
            return <div>{location.pathname + location.search + location.hash}</div>
        }
        render(<MemoryRouter initialEntries={[{pathname: '/requests', search: '?filter=test', hash: '#list', state: {requesterEmail: 'requester@example.com'}}]}>
            <RequestsPage/><LocationDisplay/>
        </MemoryRouter>)
        expect(screen.getByRole('alert')).toHaveTextContent('Request processed - an email has been sent to requester@example.com')
        fireEvent.click(screen.getByRole('button', {name: 'Close'}))
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(screen.getByText('/requests?filter=test#list')).toBeInTheDocument()
        await screen.findByRole('table')
    })
    it.each([
        ['all', 'current'],
        ['submitted', 'pending'],
        ['decided', 'processed']
    ] as const)('shows the empty message for %s requests', async (status, label) => {
        fetchRequestsMock.mockResolvedValue([])
        render(<MemoryRouter><RequestsPage status={status} /></MemoryRouter>)

        expect(await screen.findByText(`You have no ${label} requests.`)).toBeInTheDocument()
        expect(screen.queryByRole('table')).not.toBeInTheDocument()
    })

    it('shows the outstanding empty message for administrators', async () => {
        fetchRequestsMock.mockResolvedValue([])
        render(<MemoryRouter><RequestsPage status="submitted" administrator /></MemoryRouter>)

        expect(screen.getByRole('heading', {name: 'Outstanding Requests'})).toBeInTheDocument()
        expect(await screen.findByText('You have no outstanding requests.')).toBeInTheDocument()
    })

    it.each([false, true])('renders summary columns for administrator=%s', async administrator => {
        render(<MemoryRouter><RequestsPage status="submitted" administrator={administrator} /></MemoryRouter>)

        const table = await screen.findByRole('table')
        expect(within(table).getByRole('columnheader', {name: 'Status'})).toHaveStyle({fontWeight: '700'})
        const headers = within(table).getAllByRole('columnheader').map(cell => cell.textContent)
        expect(headers).toEqual([
            'Status', ...(administrator ? ['Requested by'] : []), 'Request Created Time',
            'Request Start Time', 'Request End Time', ''
        ])
        const cells = within(table).getAllByRole('cell').map(cell => cell.textContent)
        expect(cells).toEqual([
            'Approved', ...(administrator ? ['Requester'] : []), '01/01/2025 10:11',
            '01/02/2025 09:30', '01/02/2025 10:45', 'View'
        ])
        expect(screen.queryByText('You have no current requests.')).not.toBeInTheDocument()
    })

    it('opens the selected request when Edit is clicked', async () => {
        fetchRequestsMock.mockResolvedValue([request, {...request, spaceRequestId: 42}])

        function Details() {
            const {requestId} = useParams()
            const location = useLocation()
            return <div>Request {requestId}: {location.state.returnTo}</div>
        }

        render(<MemoryRouter initialEntries={['/requests?filter=test#list']}>
            <Routes>
                <Route path="/requests" element={<RequestsPage />} />
                <Route path="/requests/:requestId" element={<Details />} />
            </Routes>
        </MemoryRouter>)

        const links = await screen.findAllByRole('link', {name: 'View'})
        fireEvent.click(links[1])
        expect(screen.getByText('Request 42: /requests?filter=test#list')).toBeInTheDocument()
    })
})