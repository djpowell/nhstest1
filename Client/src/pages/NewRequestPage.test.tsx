// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import NewRequestPage from './NewRequestPage'

const api = vi.hoisted(() => ({
    fetchRegions: vi.fn<(signal?: AbortSignal) => Promise<{ regionId: number; regionName: string }[]>>(),
    fetchSites: vi.fn<(regionId: number, signal?: AbortSignal) => Promise<{ siteId: number; siteName: string }[]>>(),
    fetchBuildings: vi.fn<(regionId: number, siteId: number, signal?: AbortSignal) => Promise<{ buildingId: number; buildingName: string }[]>>(),
}))

vi.mock('../api/regions.ts', () => ({ fetchRegions: api.fetchRegions }))
vi.mock('../api/sites.ts', () => ({ fetchSites: api.fetchSites }))
vi.mock('../api/buildings.ts', () => ({ fetchBuildings: api.fetchBuildings }))

const regions = [
    { regionId: 1, regionName: 'North' },
    { regionId: 2, regionName: 'South' },
]

async function selectOption(user: ReturnType<typeof userEvent.setup>, label: string, option: string) {
    const input = await screen.findByRole('combobox', { name: label })
    await user.click(input)
    await user.clear(input)
    await user.type(input, option)
    await user.click(await screen.findByRole('option', { name: option }))
}

beforeEach(() => {
    vi.resetAllMocks()
    api.fetchRegions.mockResolvedValue(regions)
    api.fetchSites.mockResolvedValue([])
    api.fetchBuildings.mockResolvedValue([])
})

afterEach(() => cleanup())

describe('NewRequestPage location selection', () => {
    it('loads regions and synchronizes radio and autocomplete selection', async () => {
        const user = userEvent.setup()
        render(<NewRequestPage />)

        const northRadio = await screen.findByRole('radio', { name: 'North' })
        await user.click(northRadio)

        expect(northRadio).toBeChecked()
        expect(screen.getByRole('combobox', { name: 'Region' })).toHaveValue('North')
        await waitFor(() => expect(api.fetchSites).toHaveBeenCalledWith(1, expect.any(AbortSignal)))

        await selectOption(user, 'Region', 'South')

        expect(screen.getByRole('radio', { name: 'South' })).toBeChecked()
        await waitFor(() => expect(api.fetchSites).toHaveBeenCalledWith(2, expect.any(AbortSignal)))
    })

    it('loads sites and buildings and clears descendants when the region changes', async () => {
        const user = userEvent.setup()
        api.fetchSites.mockImplementation(async (regionId) => regionId === 1
            ? [{ siteId: 10, siteName: 'North Site' }]
            : [{ siteId: 20, siteName: 'South Site' }])
        api.fetchBuildings.mockResolvedValue([{ buildingId: 100, buildingName: 'North Building' }])
        render(<NewRequestPage />)

        await selectOption(user, 'Region', 'North')
        await selectOption(user, 'Site', 'North Site')
        await waitFor(() => expect(api.fetchBuildings).toHaveBeenCalledWith(1, 10, expect.any(AbortSignal)))
        await selectOption(user, 'Building', 'North Building')

        await user.click(screen.getByRole('radio', { name: 'South' }))

        expect(screen.getByRole('combobox', { name: 'Site' })).toHaveValue('')
        expect(screen.getByRole('combobox', { name: 'Building' })).toHaveValue('')
        await user.click(screen.getByRole('combobox', { name: 'Site' }))
        expect(await screen.findByRole('option', { name: 'South Site' })).toBeInTheDocument()
    })

    it('clears the building selection when the site changes', async () => {
        const user = userEvent.setup()
        api.fetchSites.mockResolvedValue([
            { siteId: 10, siteName: 'First Site' },
            { siteId: 20, siteName: 'Second Site' },
        ])
        api.fetchBuildings.mockResolvedValue([{ buildingId: 100, buildingName: 'First Building' }])
        render(<NewRequestPage />)

        await selectOption(user, 'Region', 'North')
        await selectOption(user, 'Site', 'First Site')
        await selectOption(user, 'Building', 'First Building')
        await selectOption(user, 'Site', 'Second Site')

        expect(screen.getByRole('combobox', { name: 'Building' })).toHaveValue('')
        await waitFor(() => expect(api.fetchBuildings).toHaveBeenLastCalledWith(1, 20, expect.any(AbortSignal)))
    })

    it('keeps selectors available and reports dependent request errors', async () => {
        const user = userEvent.setup()
        api.fetchSites.mockRejectedValueOnce(new Error('Sites unavailable')).mockResolvedValue([])
        render(<NewRequestPage />)

        await selectOption(user, 'Region', 'North')

        expect(await screen.findByText('Sites unavailable')).toBeInTheDocument()
        expect(screen.getByRole('combobox', { name: 'Region' })).toBeInTheDocument()

        await user.click(screen.getByRole('radio', { name: 'South' }))

        await waitFor(() => expect(api.fetchSites).toHaveBeenLastCalledWith(2, expect.any(AbortSignal)))
        expect(screen.queryByText('Sites unavailable')).not.toBeInTheDocument()
    })

    it('reports building request errors without hiding the location selectors', async () => {
        const user = userEvent.setup()
        api.fetchSites.mockResolvedValue([{ siteId: 10, siteName: 'North Site' }])
        api.fetchBuildings.mockRejectedValue(new Error('Buildings unavailable'))
        render(<NewRequestPage />)

        await selectOption(user, 'Region', 'North')
        await selectOption(user, 'Site', 'North Site')

        expect(await screen.findByText('Buildings unavailable')).toBeInTheDocument()
        expect(screen.getByRole('combobox', { name: 'Site' })).toBeInTheDocument()
        expect(screen.getByRole('combobox', { name: 'Building' })).toBeInTheDocument()
    })

    it('ignores site responses from a region that is no longer selected', async () => {
        const user = userEvent.setup()
        let resolveNorthSites!: (sites: { siteId: number; siteName: string }[]) => void
        api.fetchSites.mockImplementation((regionId) => regionId === 1
            ? new Promise(resolve => { resolveNorthSites = resolve })
            : Promise.resolve([{ siteId: 20, siteName: 'South Site' }]))
        render(<NewRequestPage />)

        await selectOption(user, 'Region', 'North')
        await waitFor(() => expect(api.fetchSites).toHaveBeenCalledWith(1, expect.any(AbortSignal)))
        await user.click(screen.getByRole('radio', { name: 'South' }))
        const siteInput = screen.getByRole('combobox', { name: 'Site' })
        await waitFor(() => expect(siteInput).not.toBeDisabled())
        await user.click(siteInput)
        await screen.findByRole('option', { name: 'South Site' })
        await act(async () => resolveNorthSites([{ siteId: 10, siteName: 'Stale North Site' }]))

        expect(screen.queryByRole('option', { name: 'Stale North Site' })).not.toBeInTheDocument()
        expect(screen.getByRole('option', { name: 'South Site' })).toBeInTheDocument()
    })
})