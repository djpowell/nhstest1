// @vitest-environment jsdom

import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import dayjs from 'dayjs'
import {submitNewRequest} from '../api/request.ts'
import type {AdminDetails, Location, RequestDates} from '../models/spaceRequest.ts'
import NewRequestPage from './NewRequestPage.tsx'

vi.mock('../api/request.ts', () => ({submitNewRequest: vi.fn()}))
vi.mock('../components/requestform/SelectDates.tsx', () => ({
    default: ({onChange}: {onChange: (value: RequestDates) => void}) => <button onClick={() => onChange({
        startDate: dayjs('2025-02-01T09:30:00'),
        endDate: dayjs('2025-02-01T10:30:00')
    })}>Set valid dates</button>
}))
vi.mock('../components/requestform/SelectLocation.tsx', () => ({
    default: ({onChange}: {onChange: (value: Location) => void}) => <button onClick={() => onChange({
        regionId: 3,
        regionName: 'North Region',
        siteId: 4,
        siteName: 'North Site',
        buildingId: 5,
        buildingName: 'Building 5'
    })}>Set valid location</button>
}))
vi.mock('../components/requestform/SelectRequirements.tsx', () => ({default: () => <div>Select Requirements</div>}))
vi.mock('../components/requestform/SelectAdmin.tsx', () => ({
    default: ({onChange}: {onChange: (value: AdminDetails) => void}) => <button onClick={() => onChange({
        costCode: 'CC-123',
        budgetHolderName: 'Budget Holder',
        budgetHolderEmail: 'holder@example.com'
    })}>Set valid admin details</button>
}))
vi.mock('../components/RequestDetailsTable.tsx', () => ({default: () => <div>Request details</div>}))

const user = {
    userId: 1,
    userName: 'Test User',
    role: 'User',
    email: 'test@example.com',
}

const submitNewRequestMock = vi.mocked(submitNewRequest)

beforeEach(() => {
    submitNewRequestMock.mockResolvedValue(undefined)
})

afterEach(() => {
    cleanup()
    vi.clearAllMocks()
})

const renderConfirmation = (withValidData = false) => {
    render(<NewRequestPage user={user}/>)

    if (withValidData) {
        fireEvent.click(screen.getByRole('button', {name: 'Set valid dates'}))
    }
    fireEvent.click(screen.getByRole('button', {name: 'Next'}))
    if (withValidData) {
        fireEvent.click(screen.getByRole('button', {name: 'Set valid location'}))
    }
    fireEvent.click(screen.getByRole('button', {name: 'Next'}))
    fireEvent.click(screen.getByRole('button', {name: 'Next'}))
    if (withValidData) {
        fireEvent.click(screen.getByRole('button', {name: 'Set valid admin details'}))
    }
    fireEvent.click(screen.getByRole('button', {name: 'Next'}))
}

describe('NewRequestPage confirmation', () => {
    it('gates Finish on agreement and keeps the checkbox state when navigating back', () => {
        renderConfirmation(true)

        const agreementCheckbox = screen.getByRole('checkbox', {name: 'I agree to the terms above'})
        expect(screen.getByRole('button', {name: 'Finish'})).toBeDisabled()

        fireEvent.click(agreementCheckbox)
        expect(screen.getByRole('button', {name: 'Finish'})).toBeEnabled()

        fireEvent.click(screen.getByRole('button', {name: 'Back'}))
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))

        expect(screen.getByRole('checkbox', {name: 'I agree to the terms above'})).toBeChecked()
        expect(screen.getByRole('button', {name: 'Finish'})).toBeEnabled()

        fireEvent.click(screen.getByRole('checkbox', {name: 'I agree to the terms above'}))
        expect(screen.getByRole('button', {name: 'Finish'})).toBeDisabled()
    })

    it('keeps Finish disabled while submitting and after a successful submission', async () => {
        let resolveSubmission!: () => void
        const submission = new Promise<void>(resolve => {
            resolveSubmission = resolve
        })
        submitNewRequestMock.mockReturnValue(submission)

        renderConfirmation(true)
        fireEvent.click(screen.getByRole('checkbox', {name: 'I agree to the terms above'}))
        fireEvent.click(screen.getByRole('button', {name: 'Finish'}))

        expect(screen.getByRole('button', {name: 'Submitting…'})).toBeDisabled()
        expect(submitNewRequestMock).toHaveBeenCalledWith({
            costCode: 'CC-123',
            budgetHolderName: 'Budget Holder',
            budgetHolderEmail: 'holder@example.com',
            buildingId: 5,
            requestedStartTime: dayjs('2025-02-01T09:30:00').format('YYYY-MM-DDTHH:mm:ss.SSSZ'),
            requestedEndTime: dayjs('2025-02-01T10:30:00').format('YYYY-MM-DDTHH:mm:ss.SSSZ'),
            sinkRequired: false,
            couchRequired: false,
            additionalRequirements: ''
        })

        await act(async () => {
            resolveSubmission()
            await submission
        })

        await waitFor(() => expect(screen.getByText('Request submitted.')).toBeInTheDocument())
        expect(screen.getByRole('button', {name: 'Finish'})).toBeDisabled()
    })

    it('shows a useful error when the draft is incomplete', async () => {
        renderConfirmation()
        fireEvent.click(screen.getByRole('checkbox', {name: 'I agree to the terms above'}))
        fireEvent.click(screen.getByRole('button', {name: 'Finish'}))

        expect(await screen.findByText('Request start date is required.')).toBeInTheDocument()
        expect(submitNewRequestMock).not.toHaveBeenCalled()
    })
})