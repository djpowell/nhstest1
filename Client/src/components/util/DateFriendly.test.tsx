// @vitest-environment jsdom

import dayjs from 'dayjs'
import 'dayjs/locale/en-gb'
import {cleanup, render, screen} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {afterEach, describe, expect, it} from 'vitest'
import DateFriendly from './DateFriendly.tsx'

afterEach(cleanup)

describe('DateFriendly', () => {
    it('renders the localized date and time', () => {
        render(<DateFriendly date={dayjs('2018-08-16T20:02:00').locale('en-gb')}/>)

        expect(screen.getByText('Thursday, 16 August 2018 20:02')).toBeInTheDocument()
    })

    it('uses a 24-hour clock with the default locale', () => {
        render(<DateFriendly date={dayjs('2018-08-16T20:02:00').locale('en')}/>)

        expect(screen.getByText('Thursday, 16 August 2018 20:02')).toBeInTheDocument()
    })

    it('renders nothing when the date is null or omitted', () => {
        const {container, rerender} = render(<DateFriendly date={null}/>)

        expect(container).toBeEmptyDOMElement()

        rerender(<DateFriendly/>)

        expect(container).toBeEmptyDOMElement()
    })

    it('renders nothing for an invalid date', () => {
        const {container} = render(<DateFriendly date={dayjs('not a date')}/>)

        expect(container).toBeEmptyDOMElement()
    })
})