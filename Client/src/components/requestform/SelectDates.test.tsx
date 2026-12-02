// @vitest-environment jsdom

import {cleanup, render, screen, waitFor} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import userEvent from '@testing-library/user-event'
import {LocalizationProvider} from '@mui/x-date-pickers'
import {AdapterDayjs} from '@mui/x-date-pickers/AdapterDayjs'
import {useState} from 'react'
import dayjs from 'dayjs'
import {afterAll, afterEach, beforeAll, describe, expect, it, vi} from 'vitest'
import type {RequestDates} from '../../models/spaceRequest.ts'
import SelectDates from './SelectDates.tsx'

beforeAll(() => {
    vi.stubEnv('TZ', 'America/New_York')
})

afterAll(() => {
    vi.unstubAllEnvs()
})

afterEach(cleanup)

const user = {
    userId: 1,
    name: 'Test User',
    role: 'User',
    roleId: 1,
    email: 'test@example.com',
}

const renderDuration = (start: string, end: string) => {
    renderDates(start, end)
}

const renderDates = (start: string, end: string) => {
    const onValidationError = vi.fn()
    render(
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <SelectDates
                user={user}
                value={{startDate: dayjs(start), endDate: dayjs(end)}}
                onChange={() => {}}
                onValidationError={onValidationError}
            />
        </LocalizationProvider>,
    )
    return onValidationError
}

describe('SelectDates duration', () => {
    it('formats days, hours, and minutes for an ordinary interval', () => {
        renderDuration('2025-02-01T10:15', '2025-02-03T12:30')

        expect(screen.getByText('2 days, 2 hours, 15 minutes')).toBeInTheDocument()
    })

    it('shows a placeholder for invalid dates', () => {
        renderDuration('invalid', '2025-02-03T12:30')

        expect(screen.getByText('—')).toBeInTheDocument()
    })

    it('rejects reversed dates', () => {
        renderDuration('2025-02-03T12:30', '2025-02-01T10:15')

        expect(screen.getByRole('alert')).toHaveTextContent('Ensure that the end date is after the start date')
        expect(screen.getByRole('row', {name: /Duration/})).toContainElement(screen.getByRole('alert'))
    })

    it('rejects equal dates', () => {
        renderDuration('2025-02-01T10:15', '2025-02-01T10:15')

        expect(screen.getByRole('alert')).toHaveTextContent('Ensure that the end date is after the start date')
    })

    it('shows zero minutes for durations under one minute', () => {
        renderDuration('2025-02-01T10:15:00', '2025-02-01T10:15:59')

        expect(screen.getByText('0 minutes')).toBeInTheDocument()
    })

    it('does not show an error or the old guidance for a valid interval', () => {
        renderDuration('2025-02-01T10:15', '2025-02-01T11:15')

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(screen.queryByText('Choose valid start and end dates; bookings must be at least one minute long.'))
            .not.toBeInTheDocument()
    })

    it('counts a spring-forward calendar day as one day', () => {
        expect(dayjs('2025-03-08T12:00').utcOffset()).toBe(-300)
        expect(dayjs('2025-03-09T12:00').utcOffset()).toBe(-240)

        renderDuration('2025-03-08T12:00', '2025-03-09T12:00')

        expect(screen.getByText('1 day')).toBeInTheDocument()
    })

    it('counts a fall-back calendar day as one day', () => {
        renderDuration('2025-11-01T12:00', '2025-11-02T12:00')

        expect(screen.getByText('1 day')).toBeInTheDocument()
    })

    it('backs off when a calendar-day addition crosses a nonexistent local time', () => {
        renderDuration('2025-03-08T02:30', '2025-03-09T03:00')

        expect(screen.getByText('23 hours, 30 minutes')).toBeInTheDocument()
    })

    it('reports invalid picker values to the page', async () => {
        const onValidationError = renderDates('invalid', '2025-02-03T12:30')

        await waitFor(() => expect(onValidationError).toHaveBeenCalledWith('startDate', true))
    })

    it('reports the end date constraint error to the page', async () => {
        const onValidationError = renderDates('2025-02-03T12:30', '2025-02-01T10:15')

        await waitFor(() => {
            expect(onValidationError).toHaveBeenCalledWith('endDate', true)
        })
    })

    it('allows selecting a start date after the current end date', async () => {
        renderDates('2025-02-01T10:15', '2025-02-01T11:15')

        await userEvent.click(screen.getAllByRole('button', {name: /Choose date/})[0])
        expect(screen.getByRole('gridcell', {name: '2'})).toBeEnabled()
    })

    it('leaves the end blank when selecting a start date', async () => {
        const onChange = vi.fn()
        const ControlledDates = () => {
            const [value, setValue] = useState<RequestDates>({startDate: null, endDate: null})
            return <SelectDates user={user} value={value} onChange={nextValue => {
                onChange(nextValue)
                setValue(nextValue)
            }} onValidationError={() => {}}/>
        }
        render(<LocalizationProvider dateAdapter={AdapterDayjs}><ControlledDates/></LocalizationProvider>)

        await userEvent.click(screen.getAllByRole('button', {name: /Choose date/})[0])
        await userEvent.click(screen.getAllByRole('gridcell', {name: '15'})[0])

        await waitFor(() => expect(onChange.mock.lastCall?.[0].startDate).not.toBeNull())
        expect(onChange.mock.lastCall?.[0].endDate).toBeNull()
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('preserves the end date when changing or clearing the start', async () => {
        const onChange = vi.fn()
        const onValidationError = vi.fn()
        const ControlledDates = () => {
            const [value, setValue] = useState<RequestDates>({
                startDate: dayjs('2025-02-01T10:15'),
                endDate: dayjs('2025-02-01T11:15')
            })

            return <SelectDates
                user={user}
                value={value}
                onChange={nextValue => {
                    onChange(nextValue)
                    setValue(nextValue)
                }}
                onValidationError={onValidationError}
            />
        }
        render(
            <LocalizationProvider dateAdapter={AdapterDayjs}>
                <ControlledDates/>
            </LocalizationProvider>,
        )

        await userEvent.click(screen.getAllByRole('button', {name: /Choose date/})[0])
        await userEvent.click(screen.getByRole('gridcell', {name: '2'}))
        await waitFor(() => expect(onChange.mock.lastCall?.[0].startDate.date()).toBe(2))
        expect(onChange.mock.lastCall?.[0].endDate.isSame(dayjs('2025-02-01T11:15'))).toBe(true)
        expect(screen.getByRole('alert')).toHaveTextContent('Ensure that the end date is after the start date')

        await userEvent.keyboard('{Escape}')
        await userEvent.click(screen.getByRole('group', {name: 'Start'}))
        await userEvent.keyboard('{Control>}a{/Control}{Backspace}')

        await waitFor(() => expect(onChange.mock.lastCall?.[0].startDate).toBeNull())
        expect(onChange.mock.lastCall?.[0].endDate.isSame(dayjs('2025-02-01T11:15'))).toBe(true)
    })
})