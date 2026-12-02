// @vitest-environment jsdom

import {act, cleanup, fireEvent, render as renderComponent, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {Link, MemoryRouter, Route, Routes} from 'react-router'
import type {ReactElement} from 'react'
import dayjs from 'dayjs'
import {submitNewRequest} from '../api/request.ts'
import type {Location, RequestDates} from '../models/spaceRequest.ts'
import NewRequestPage from './NewRequestPage.tsx'

vi.mock('../api/request.ts', () => ({submitNewRequest: vi.fn()}))
vi.mock('../components/requestform/SelectDates.tsx', () => ({
    default: ({onChange, onValidationError}: {
        onChange: (value: RequestDates) => void
        onValidationError?: (field: 'startDate' | 'endDate', hasError: boolean) => void
    }) => <>
        <button onClick={() => onChange({startDate: null, endDate: null})}>Clear dates</button>
        <button onClick={() => onChange({startDate: dayjs('2025-02-01T09:30:00'), endDate: null})}>Set start only</button>
        <button onClick={() => onChange({startDate: dayjs('invalid'), endDate: dayjs('2025-02-01T10:30:00')})}>Set invalid dates</button>
        <button onClick={() => onChange({
            startDate: dayjs('2025-02-01T11:30:00'),
            endDate: dayjs('2025-02-01T10:30:00')
        })}>Set reversed dates</button>
        <button onClick={() => onChange({
            startDate: dayjs('2025-02-01T09:30:00'),
            endDate: dayjs('2025-02-01T09:30:00')
        })}>Set equal dates</button>
        <button onClick={() => onChange({
            startDate: dayjs('2025-02-01T09:30:00'),
            endDate: dayjs('2025-02-01T09:30:59.999')
        })}>Set under-one-minute dates</button>
        <button onClick={() => onChange({
            startDate: dayjs('2025-02-01T09:30:00'),
            endDate: dayjs('2025-02-01T09:31:00')
        })}>Set one-minute dates</button>
        <button onClick={() => onChange({
            startDate: dayjs('2025-02-01T09:30:00'),
            endDate: dayjs('2025-02-01T10:30:00')
        })}>Set valid dates</button>
        <button onClick={() => onValidationError?.('endDate', true)}>Report picker error</button>
        <button onClick={() => onValidationError?.('endDate', false)}>Clear picker error</button>
    </>
}))
vi.mock('../components/requestform/SelectLocation.tsx', () => ({
    default: ({onChange}: {onChange: (value: Location) => void}) => <>
        <button onClick={() => onChange({
            regionId: 3,
            regionName: 'North Region',
            siteId: 4,
            siteName: 'North Site',
            buildingId: null,
            buildingName: null
        })}>Set location without building</button>
        <button onClick={() => onChange({
            regionId: 3,
            regionName: 'North Region',
            siteId: 4,
            siteName: 'North Site',
            buildingId: 0,
            buildingName: 'Building 0'
        })}>Set invalid building</button>
        <button onClick={() => onChange({
            regionId: 3,
            regionName: 'North Region',
            siteId: 4,
            siteName: 'North Site',
            buildingId: 5,
            buildingName: 'Building 5'
        })}>Set valid location</button>
    </>
}))
vi.mock('../components/requestform/SelectRequirements.tsx', () => ({
    default: () => <div data-testid="requirements-step">Select Requirements</div>
}))
vi.mock('../components/RequestDetailsTable.tsx', () => ({default: () => <div>Request details</div>}))

const user = {
    userId: 1,
    name: 'Test User',
    role: 'User',
    roleId: 1,
    email: 'test@example.com',
}

const submitNewRequestMock = vi.mocked(submitNewRequest)

const fillAdminDetails = (costCode = 'CC-123', name = 'Budget Holder', email = 'holder@example.com') => {
    fireEvent.change(screen.getByRole('textbox', {name: 'Cost Code'}), {target: {value: costCode}})
    fireEvent.change(screen.getByRole('textbox', {name: 'Budget Holder Name'}), {target: {value: name}})
    fireEvent.change(screen.getByRole('textbox', {name: 'Budget Holder Email'}), {target: {value: email}})
}

const render = (element: ReactElement) => renderComponent(
    <MemoryRouter initialEntries={['/requests/new']}>
        <Routes>
            <Route path="/requests/new" element={element}/>
            <Route path="/" element={<h1>Home</h1>}/>
            <Route path="/requests" element={<>
                <h1>Requests</h1>
                <Link to="/requests/new">New Request</Link>
            </>}/>
        </Routes>
    </MemoryRouter>
)

beforeEach(() => {
    submitNewRequestMock.mockResolvedValue(undefined)
})

it('keeps progress above the form and updates it when moving between steps', () => {
    render(<NewRequestPage user={user}/>)

    expect(screen.getByRole('heading', {name: 'New Request', level: 1})).toBeInTheDocument()
    const progress = screen.getByRole('region', {name: 'Request progress'})
    expect(progress.compareDocumentPosition(screen.getByRole('button', {name: 'Set valid dates'})) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByText('Select Dates')).toHaveClass('Mui-active')
    expect(screen.getByRole('button', {name: 'Back'})).toBeDisabled()
    expect(screen.getByRole('button', {name: 'Cancel'})).toBeEnabled()

    fireEvent.click(screen.getByRole('button', {name: 'Set valid dates'}))
    fireEvent.click(screen.getByRole('button', {name: 'Next'}))
    expect(screen.getByText('Select Location')).toHaveClass('Mui-active')
    fireEvent.click(screen.getByRole('button', {name: 'Back'}))
    expect(screen.getByText('Select Dates')).toHaveClass('Mui-active')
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
        fillAdminDetails()
    }
    fireEvent.click(screen.getByRole('button', {name: 'Next'}))
}

describe('NewRequestPage confirmation', () => {
    it('gates Finish on agreement and keeps the checkbox state when navigating back', () => {
        renderConfirmation(true)

        const agreementCheckbox = screen.getByRole('checkbox', {name: 'I agree to the terms above'})
        expect(screen.getByRole('button', {name: 'Finish'})).toBeDisabled()
        fireEvent.click(screen.getByRole('button', {name: 'Finish'}))
        expect(submitNewRequestMock).not.toHaveBeenCalled()

        fireEvent.click(agreementCheckbox)
        expect(screen.getByRole('button', {name: 'Finish'})).toBeEnabled()

        fireEvent.click(screen.getByRole('button', {name: 'Back'}))
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))

        expect(screen.getByRole('checkbox', {name: 'I agree to the terms above'})).toBeChecked()
        expect(screen.getByRole('button', {name: 'Finish'})).toBeEnabled()

        fireEvent.click(screen.getByRole('checkbox', {name: 'I agree to the terms above'}))
        expect(screen.getByRole('button', {name: 'Finish'})).toBeDisabled()
    })

    it('keeps Finish disabled while submitting and returns home on success', async () => {
        let resolveSubmission!: () => void
        const submission = new Promise<void>(resolve => {
            resolveSubmission = resolve
        })
        submitNewRequestMock.mockReturnValue(submission)

        renderConfirmation(true)
        fireEvent.click(screen.getByRole('checkbox', {name: 'I agree to the terms above'}))
        fireEvent.click(screen.getByRole('button', {name: 'Finish'}))

        expect(screen.getByRole('button', {name: 'Submitting…'})).toBeDisabled()
        expect(screen.getByRole('button', {name: 'Cancel'})).toBeDisabled()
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

        expect(screen.getByRole('heading', {name: 'Home'})).toBeInTheDocument()
    })

    it('blocks advancing from the incomplete date step', () => {
        renderConfirmation()
        expect(screen.getByRole('button', {name: 'Next'})).toBeDisabled()
        expect(submitNewRequestMock).not.toHaveBeenCalled()
    })

    it('allows the requirements step to be skipped but requires nonblank administrator details', () => {
        render(<NewRequestPage user={user}/>)
        fireEvent.click(screen.getByRole('button', {name: 'Set valid dates'}))
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))
        fireEvent.click(screen.getByRole('button', {name: 'Set valid location'}))
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))

        expect(screen.getByTestId('requirements-step')).toBeInTheDocument()
        expect(screen.getByRole('button', {name: 'Next'})).toBeEnabled()
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))

        const nextButton = screen.getByRole('button', {name: 'Next'})
        expect(screen.getByRole('textbox', {name: 'Cost Code'})).toBeRequired()
        expect(screen.getByRole('textbox', {name: 'Budget Holder Name'})).toBeRequired()
        expect(screen.getByRole('textbox', {name: 'Budget Holder Email'})).toBeRequired()
        expect(nextButton).toBeDisabled()
        expect(screen.queryByText('Cost code is required.')).not.toBeInTheDocument()
        expect(screen.queryByText('Budget holder name is required.')).not.toBeInTheDocument()
        expect(screen.queryByText('Budget holder email is required.')).not.toBeInTheDocument()
        expect(screen.getByRole('textbox', {name: 'Cost Code'})).not.toHaveAttribute('aria-invalid', 'true')
        expect(screen.getByRole('textbox', {name: 'Budget Holder Name'})).not.toHaveAttribute('aria-invalid', 'true')
        expect(screen.getByRole('textbox', {name: 'Budget Holder Email'})).not.toHaveAttribute('aria-invalid', 'true')

        fillAdminDetails('  ', '  ', '  ')
        expect(nextButton).toBeDisabled()
        expect(screen.getByRole('textbox', {name: 'Cost Code'})).not.toHaveAttribute('aria-invalid', 'true')
        expect(screen.getByRole('textbox', {name: 'Budget Holder Name'})).not.toHaveAttribute('aria-invalid', 'true')
        expect(screen.getByRole('textbox', {name: 'Budget Holder Email'})).not.toHaveAttribute('aria-invalid', 'true')
        expect(submitNewRequestMock).not.toHaveBeenCalled()

        fillAdminDetails('CC-123', 'Budget Holder', 'not-an-email')
        expect(nextButton).toBeDisabled()
        expect(screen.getByRole('textbox', {name: 'Budget Holder Email'})).not.toHaveAttribute('aria-invalid', 'true')

        fillAdminDetails('CC-123', 'Budget Holder', ' holder@example.com ')
        expect(nextButton).toBeEnabled()
    })

    it('allows retrying after a failed submission', async () => {
        submitNewRequestMock
            .mockRejectedValueOnce(new Error('Request failed.'))
            .mockResolvedValueOnce(undefined)

        renderConfirmation(true)
        fireEvent.click(screen.getByRole('checkbox', {name: 'I agree to the terms above'}))
        fireEvent.click(screen.getByRole('button', {name: 'Finish'}))

        expect(await screen.findByText('Request failed.')).toBeInTheDocument()
        expect(screen.getByRole('button', {name: 'Finish'})).toBeEnabled()

        fireEvent.click(screen.getByRole('button', {name: 'Finish'}))
        expect(await screen.findByRole('heading', {name: 'Home'})).toBeInTheDocument()
        expect(submitNewRequestMock).toHaveBeenCalledTimes(2)
    })
})

describe('NewRequestPage cancellation', () => {
    it('returns to requests without submitting when cancelled from the first step', () => {
        render(<NewRequestPage user={user}/>)

        fireEvent.click(screen.getByRole('button', {name: 'Cancel'}))

        expect(screen.getByRole('heading', {name: 'Requests'})).toBeInTheDocument()
        expect(submitNewRequestMock).not.toHaveBeenCalled()
    })

    it('discards the draft from a later step and starts fresh when reopened', () => {
        render(<NewRequestPage user={user}/>)

        fireEvent.click(screen.getByRole('button', {name: 'Set valid dates'}))
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))
        fireEvent.click(screen.getByRole('button', {name: 'Set valid location'}))
        fireEvent.click(screen.getByRole('button', {name: 'Cancel'}))

        expect(screen.getByRole('heading', {name: 'Requests'})).toBeInTheDocument()
        expect(submitNewRequestMock).not.toHaveBeenCalled()

        fireEvent.click(screen.getByRole('link', {name: 'New Request'}))

        expect(screen.getByRole('button', {name: 'Set valid dates'})).toBeInTheDocument()
        expect(screen.getByRole('button', {name: 'Next'})).toBeDisabled()
    })
})

describe('NewRequestPage date and location validation', () => {
    it('requires valid dates with at least one minute between start and end', () => {
        render(<NewRequestPage user={user}/>)

        const nextButton = screen.getByRole('button', {name: 'Next'})
        expect(nextButton).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Set start only'}))
        expect(nextButton).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Set invalid dates'}))
        expect(nextButton).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Set reversed dates'}))
        expect(nextButton).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Set equal dates'}))
        expect(nextButton).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Set under-one-minute dates'}))
        expect(nextButton).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Set one-minute dates'}))
        expect(nextButton).toBeEnabled()

        fireEvent.click(screen.getByRole('button', {name: 'Clear dates'}))
        expect(nextButton).toBeDisabled()
    })

    it('keeps Next disabled while the picker reports an error', () => {
        render(<NewRequestPage user={user}/>)

        fireEvent.click(screen.getByRole('button', {name: 'Set valid dates'}))
        const nextButton = screen.getByRole('button', {name: 'Next'})
        expect(nextButton).toBeEnabled()

        fireEvent.click(screen.getByRole('button', {name: 'Report picker error'}))
        expect(nextButton).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Clear picker error'}))
        expect(nextButton).toBeEnabled()
    })

    it('requires a building and preserves Back navigation', () => {
        render(<NewRequestPage user={user}/>)

        fireEvent.click(screen.getByRole('button', {name: 'Set valid dates'}))
        fireEvent.click(screen.getByRole('button', {name: 'Next'}))

        const nextButton = screen.getByRole('button', {name: 'Next'})
        expect(nextButton).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Set location without building'}))
        expect(nextButton).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Set invalid building'}))
        expect(nextButton).toBeDisabled()

        fireEvent.click(screen.getByRole('button', {name: 'Set valid location'}))
        expect(nextButton).toBeEnabled()
        fireEvent.click(nextButton)
        expect(screen.getByTestId('requirements-step')).toBeInTheDocument()

        fireEvent.click(screen.getByRole('button', {name: 'Back'}))
        expect(screen.getByRole('button', {name: 'Set valid location'})).toBeInTheDocument()
        expect(screen.getByRole('button', {name: 'Next'})).toBeEnabled()
    })
})