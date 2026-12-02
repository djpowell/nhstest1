// @vitest-environment jsdom

import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import dayjs from 'dayjs'
import {MemoryRouter, Route, Routes, useParams} from 'react-router'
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

    it('renders request list values from the structured model', async () => {
        render(<MemoryRouter><RequestsPage /></MemoryRouter>)

        await waitFor(() => {
            expect(screen.getByRole('cell', {name: 'CC-123'})).toBeInTheDocument()
            expect(screen.getByRole('cell', {name: '8'})).toBeInTheDocument()
        })
        expect(screen.queryByText('You have no current requests.')).not.toBeInTheDocument()
    })

    it('opens the selected request when Edit is clicked', async () => {
        fetchRequestsMock.mockResolvedValue([request, {...request, spaceRequestId: 42}])

        function Details() {
            const {requestId} = useParams()
            return <div>Request {requestId}</div>
        }

        render(<MemoryRouter initialEntries={['/requests']}>
            <Routes>
                <Route path="/requests" element={<RequestsPage />} />
                <Route path="/requests/:requestId" element={<Details />} />
            </Routes>
        </MemoryRouter>)

        const links = await screen.findAllByRole('link', {name: 'View'})
        fireEvent.click(links[1])
        expect(screen.getByText('Request 42')).toBeInTheDocument()
    })
})