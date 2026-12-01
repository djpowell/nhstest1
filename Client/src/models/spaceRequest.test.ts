import dayjs from 'dayjs'
import {describe, expect, it} from 'vitest'
import {
    fromSpaceRequestDetails,
    toNewSpaceRequest,
    toSpaceRequestDetails,
    type SpaceRequestDetails,
    type StructuredRequestDraft
} from './spaceRequest.ts'

const response: SpaceRequestDetails = {
    spaceRequestId: 42,
    buildingId: 5,
    buildingName: 'Building 5',
    siteId: 4,
    siteName: 'North Site',
    regionId: 3,
    regionName: 'North Region',
    statusId: 2,
    statusCaption: 'Approved',
    budgetHolderEmail: 'holder@example.com',
    budgetHolderName: 'Budget Holder',
    costCode: 'CC-123',
    couchRequired: true,
    sinkRequired: false,
    requestApprovedTime: '2025-01-03T04:05:06.1234567+02:00',
    requestCreatedTime: '2025-01-01T10:11:12.9876543Z',
    requestedStartTime: '2025-02-01T09:30:00.0012345',
    requestedEndTime: '2025-02-01T10:45:00.9999999-05:00',
    userId: 8,
    name: 'Requester',
    email: 'requester@example.com',
    roleId: 6,
    roleCaption: 'Administrator',
    additionalRequirements: 'Near a window'
}

const draft: StructuredRequestDraft = {
    user: {
        userId: 8,
        name: 'Requester',
        email: 'requester@example.com',
        role: 'User',
        roleId: 1
    },
    requestDates: {
        startDate: dayjs('2025-02-01T09:30:00.001'),
        endDate: dayjs('2025-02-01T10:45:00.999')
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

describe('space request mappings', () => {
    it('maps every response field into shared structured segments and back losslessly', () => {
        const details = fromSpaceRequestDetails(response)

        expect(details).toMatchObject({
            spaceRequestId: 42,
            user: {
                userId: 8,
                name: 'Requester',
                email: 'requester@example.com',
                role: 'Administrator',
                roleId: 6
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
                additionalRequirements: 'Near a window'
            },
            adminDetails: {
                costCode: 'CC-123',
                budgetHolderName: 'Budget Holder',
                budgetHolderEmail: 'holder@example.com'
            },
            approvalDetails: {
                statusId: 2,
                statusCaption: 'Approved'
            }
        })
        expect(details.requestCreatedTime.isValid()).toBe(true)
        expect(details.approvalDetails.requestApprovedTime?.isValid()).toBe(true)
        expect(details.requestDates.startDate.isValid()).toBe(true)
        expect(details.requestDates.endDate.isValid()).toBe(true)
        expect(toSpaceRequestDetails(details)).toEqual(response)
    })

    it('preserves null approval and additional requirements', () => {
        const json = {
            ...response,
            requestApprovedTime: null,
            additionalRequirements: null
        }

        const details = fromSpaceRequestDetails(json)

        expect(details.approvalDetails.requestApprovedTime).toBeNull()
        expect(details.requirements.additionalRequirements).toBeNull()
        expect(toSpaceRequestDetails(details)).toMatchObject({
            requestApprovedTime: null,
            additionalRequirements: null
        })
    })

    it('uses Day.js parsing and rejects values Day.js considers invalid', () => {
        const normalizedDate = dayjs('2025-02-30T09:30:00')
        expect(normalizedDate.isValid()).toBe(true)
        expect(fromSpaceRequestDetails({...response, requestedStartTime: '2025-02-30T09:30:00'})
            .requestDates.startDate.valueOf()).toBe(normalizedDate.valueOf())
        expect(() => fromSpaceRequestDetails({...response, requestCreatedTime: 'not a date'}))
            .toThrow('Request creation time must be a valid date string.')
        expect(() => fromSpaceRequestDetails({...response, requestApprovedTime: '2025-01-03T25:05:06Z'}))
            .toThrow('Request approval time must be a valid date string.')
        expect(() => fromSpaceRequestDetails({...response, requestedStartTime: undefined as unknown as string}))
            .toThrow('Request start time must be a valid date string.')
    })

    it('serializes changed dates using local offset and millisecond precision', () => {
        const details = fromSpaceRequestDetails(response)
        const changedStart = dayjs('2025-04-05T06:07:08.009')
        const changedCreated = dayjs('2025-04-06T07:08:09.010')
        const updated = {
            ...details,
            requestDates: {...details.requestDates, startDate: changedStart},
            requestCreatedTime: changedCreated
        }

        const serialized = toSpaceRequestDetails(updated)

        expect(serialized.requestedStartTime).toBe(changedStart.format('YYYY-MM-DDTHH:mm:ss.SSSZ'))
        expect(serialized.requestCreatedTime).toBe(changedCreated.format('YYYY-MM-DDTHH:mm:ss.SSSZ'))
        expect(serialized.requestedEndTime).toBe(response.requestedEndTime)
    })

    it('creates only the POST payload, preserving entered text', () => {
        const payload = toNewSpaceRequest(draft)

        expect(payload).toEqual({
            costCode: 'CC-123',
            budgetHolderName: 'Budget Holder',
            budgetHolderEmail: 'holder@example.com',
            buildingId: 5,
            requestedStartTime: draft.requestDates.startDate!.format('YYYY-MM-DDTHH:mm:ss.SSSZ'),
            requestedEndTime: draft.requestDates.endDate!.format('YYYY-MM-DDTHH:mm:ss.SSSZ'),
            sinkRequired: false,
            couchRequired: true,
            additionalRequirements: null
        })
        expect(Object.keys(payload)).toEqual([
            'costCode', 'budgetHolderName', 'budgetHolderEmail', 'buildingId', 'requestedStartTime',
            'requestedEndTime', 'sinkRequired', 'couchRequired', 'additionalRequirements'
        ])
    })

    it('rejects missing or invalid dates, reversed dates, missing building, and blank admin fields', () => {
        expect(() => toNewSpaceRequest({...draft, requestDates: {...draft.requestDates, startDate: null}}))
            .toThrow('Request start date is required.')
        expect(() => toNewSpaceRequest({...draft, requestDates: {...draft.requestDates, endDate: dayjs('invalid')}}))
            .toThrow('Request end date must be valid.')
        expect(() => toNewSpaceRequest({
            ...draft,
            requestDates: {startDate: draft.requestDates.endDate, endDate: draft.requestDates.startDate}
        })).toThrow('Request end date must be on or after the start date.')
        expect(() => toNewSpaceRequest({...draft, location: {...draft.location, buildingId: null}}))
            .toThrow('A building must be selected.')
        expect(() => toNewSpaceRequest({...draft, adminDetails: {...draft.adminDetails, costCode: '  '}}))
            .toThrow('Cost code is required.')
        expect(() => toNewSpaceRequest({...draft, adminDetails: {...draft.adminDetails, budgetHolderName: ''}}))
            .toThrow('Budget holder name is required.')
        expect(() => toNewSpaceRequest({...draft, adminDetails: {...draft.adminDetails, budgetHolderEmail: '  '}}))
            .toThrow('Budget holder email is required.')
    })

    it('rejects bookings shorter than one minute and accepts the one-minute boundary', () => {
        const startDate = dayjs('2025-02-01T09:30:00')

        for (const endDate of [startDate, startDate.add(59, 'seconds')]) {
            expect(() => toNewSpaceRequest({...draft, requestDates: {startDate, endDate}}))
                .toThrow('Request duration must be at least one minute.')
        }

        const payload = toNewSpaceRequest({
            ...draft,
            requestDates: {startDate, endDate: startDate.add(1, 'minute')}
        })
        expect(payload.requestedEndTime).toBe(startDate.add(1, 'minute').format('YYYY-MM-DDTHH:mm:ss.SSSZ'))
    })

    it('requires a minimally valid budget holder email and serializes it trimmed', () => {
        for (const budgetHolderEmail of ['invalid', 'holder@localhost', '@example.com', 'holder@example.']) {
            expect(() => toNewSpaceRequest({...draft, adminDetails: {...draft.adminDetails, budgetHolderEmail}}))
                .toThrow('Budget holder email must be valid.')
        }

        const payload = toNewSpaceRequest({
            ...draft,
            adminDetails: {...draft.adminDetails, budgetHolderEmail: ' holder@example.com '}
        })
        expect(payload.budgetHolderEmail).toBe('holder@example.com')
    })
})