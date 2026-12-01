// @vitest-environment jsdom

import {cleanup, render, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {LocalizationProvider} from '@mui/x-date-pickers'
import {AdapterDayjs} from '@mui/x-date-pickers/AdapterDayjs'
import dayjs from 'dayjs'
import {afterAll, afterEach, beforeAll, describe, expect, it, vi} from 'vitest'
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
    userName: 'Test User',
    role: 'User',
    email: 'test@example.com',
}

const renderDuration = (start: string, end: string) => {
    render(
        <LocalizationProvider dateAdapter={AdapterDayjs}>
            <SelectDates
                user={user}
                value={{startDate: dayjs(start), endDate: dayjs(end)}}
                onChange={() => {}}
            />
        </LocalizationProvider>,
    )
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

        expect(screen.getByText('Invalid duration')).toBeInTheDocument()
    })

    it('shows zero minutes for equal dates', () => {
        renderDuration('2025-02-01T10:15', '2025-02-01T10:15')

        expect(screen.getByText('0 minutes')).toBeInTheDocument()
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
})