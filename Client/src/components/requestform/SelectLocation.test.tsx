// @vitest-environment jsdom

import {cleanup, render, screen, within} from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import {afterEach, expect, it, vi} from 'vitest'
import SelectLocation from './SelectLocation'

vi.mock('../../api/regions.ts', () => ({fetchRegions: vi.fn().mockResolvedValue([])}))

afterEach(cleanup)

it('places each location field in a separate table row without a location heading', () => {
    render(<SelectLocation value={{regionId: null, regionName: null, siteId: null, siteName: null, buildingId: null, buildingName: null}} onChange={vi.fn()}/>)

    expect(screen.queryByRole('heading', {name: /select location/i})).not.toBeInTheDocument()
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows).toHaveLength(3)
    for (const [index, label] of ['Region', 'Site', 'Building'].entries()) {
        expect(within(rows[index]).getAllByRole('rowheader')[0]).toHaveTextContent(label)
        expect(rows[index].firstElementChild).toHaveAttribute('scope', 'row')
    }
    expect(within(rows[0]).getByRole('combobox', {name: 'Region'})).toBeInTheDocument()
    expect(within(rows[1]).getByRole('combobox', {name: 'Site'})).toBeDisabled()
    expect(within(rows[2]).getByRole('combobox', {name: /Building/})).toBeDisabled()
})