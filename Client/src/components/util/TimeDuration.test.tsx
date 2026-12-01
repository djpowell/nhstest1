// @vitest-environment jsdom

import {cleanup, render, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import dayjs from 'dayjs'
import {afterEach, describe, expect, it} from 'vitest'
import TimeDuration from './TimeDuration.tsx'

afterEach(cleanup)

describe('TimeDuration', () => {
    it('shows a placeholder when either date is missing', () => {
        render(<TimeDuration startDate={null} endDate={dayjs('2025-02-03T12:30')}/>)

        expect(screen.getByText('—')).toBeInTheDocument()
    })

    it('formats singular and plural time units', () => {
        const {rerender} = render(
            <TimeDuration startDate={dayjs('2025-02-01T10:15')} endDate={dayjs('2025-02-02T11:16')}/>,
        )

        expect(screen.getByText('1 day, 1 hour, 1 minute')).toBeInTheDocument()

        rerender(<TimeDuration startDate={dayjs('2025-02-01T10:15')} endDate={dayjs('2025-02-03T12:30')}/>)

        expect(screen.getByText('2 days, 2 hours, 15 minutes')).toBeInTheDocument()
    })

    it('updates when the dates change', () => {
        const {rerender} = render(
            <TimeDuration startDate={dayjs('2025-02-01T10:15')} endDate={dayjs('2025-02-01T10:15')}/>,
        )

        rerender(<TimeDuration startDate={dayjs('2025-02-01T10:15')} endDate={dayjs('2025-02-01T11:15')}/>)

        expect(screen.getByText('1 hour')).toBeInTheDocument()
    })

    it('counts local calendar days across daylight saving transitions', () => {
        const processEnvironment = (globalThis as typeof globalThis & {
            process: {env: Record<string, string | undefined>}
        }).process.env
        const previousTimeZone = processEnvironment.TZ
        processEnvironment.TZ = 'America/New_York'

        try {
            const {rerender} = render(
                <TimeDuration startDate={dayjs('2025-03-08T12:00')} endDate={dayjs('2025-03-09T12:00')}/>,
            )

            expect(screen.getByText('1 day')).toBeInTheDocument()

            rerender(<TimeDuration startDate={dayjs('2025-11-01T12:00')} endDate={dayjs('2025-11-02T12:00')}/>)
            expect(screen.getByText('1 day')).toBeInTheDocument()
        } finally {
            processEnvironment.TZ = previousTimeZone
        }
    })
})