// @vitest-environment jsdom

import {cleanup, render, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import dayjs from 'dayjs'
import {afterEach, describe, expect, it} from 'vitest'
import RequestDetailsTable from './RequestDetailsTable.tsx'
import type {StructuredRequestDetails, StructuredRequestDraft} from '../models/spaceRequest.ts'

afterEach(cleanup)

const draft: StructuredRequestDraft = {
    user: {
        userId: 8,
        name: 'Requester',
        email: 'requester@example.com',
        role: 'User',
        roleId: 1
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
    }
}

const details: StructuredRequestDetails = {
    ...draft,
    spaceRequestId: 42,
    user: {...draft.user, role: 'Administrator', roleId: 6},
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
    requestCreatedTime: dayjs('2025-01-01T10:11:12'),
    approvalDetails: {
        statusId: 2,
        statusCaption: 'Approved',
        requestApprovedTime: null
    }
}

describe('RequestDetailsTable', () => {
    it('renders draft segments without fetched request metadata', () => {
        render(<RequestDetailsTable request={draft} forApproval={false}/>)

        expect(screen.getByText('Requester')).toBeInTheDocument()
        expect(screen.getByText('Budget Holder')).toBeInTheDocument()
        expect(screen.getByText('North Region')).toBeInTheDocument()
        expect(screen.queryByText('Request ID')).not.toBeInTheDocument()
        expect(screen.queryByText('Request Created Time')).not.toBeInTheDocument()
        expect(screen.queryByText('Request Approved Time')).not.toBeInTheDocument()
        expect(screen.queryByText('Status')).not.toBeInTheDocument()
    })

    it('renders fetched admin metadata and handles a missing approval time', () => {
        render(<RequestDetailsTable request={details} forApproval={true}/>)

        expect(screen.getByText('Request ID')).toBeInTheDocument()
        expect(screen.getByText('42')).toBeInTheDocument()
        expect(screen.getByText('Request Created Time')).toBeInTheDocument()
        expect(screen.getByText('Request Approved Time')).toBeInTheDocument()
        expect(screen.getByText('Status')).toBeInTheDocument()
        expect(screen.getByRole('status')).toHaveTextContent('Approved')
        expect(screen.queryByText('Invalid Date')).not.toBeInTheDocument()
    })
})