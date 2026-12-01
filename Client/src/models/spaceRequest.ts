import dayjs, {type Dayjs} from 'dayjs'
import type {User} from '../api/user.ts'

export interface SpaceRequestDetails {
    spaceRequestId: number
    buildingId: number
    buildingName: string
    siteId: number
    siteName: string
    regionId: number
    regionName: string
    statusId: number
    statusCaption: string
    budgetHolderEmail: string
    budgetHolderName: string
    costCode: string
    couchRequired: boolean
    sinkRequired: boolean
    requestApprovedTime: string | null
    requestCreatedTime: string
    requestedStartTime: string
    requestedEndTime: string
    userId: number
    name: string
    email: string
    roleId: number
    roleCaption: string
    additionalRequirements: string | null
}

export function getRequestStatusCaption(statusId: number, statusCaption: string): string {
    return statusId === 2 ? 'Accepted' : statusCaption
}

export interface NewSpaceRequest {
    costCode: string
    budgetHolderName: string
    budgetHolderEmail: string
    buildingId: number
    requestedStartTime: string
    requestedEndTime: string
    sinkRequired: boolean
    couchRequired: boolean
    additionalRequirements: string | null
}

export interface RequestDates {
    startDate: Dayjs | null
    endDate: Dayjs | null
}

export interface Location {
    regionId: number | null
    regionName: string | null
    siteId: number | null
    siteName: string | null
    buildingId: number | null
    buildingName: string | null
}

export interface Requirements {
    couchRequired: boolean
    sinkRequired: boolean
    additionalRequirements: string | null
}

export interface AdminDetails {
    costCode: string
    budgetHolderName: string
    budgetHolderEmail: string
}

export function isValidEmailAddress(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export interface StructuredRequestDraft {
    user: User
    requestDates: RequestDates
    location: Location
    requirements: Requirements
    adminDetails: AdminDetails
}

type RequiredLocation = {
    [Key in keyof Location]-?: NonNullable<Location[Key]>
}

type RequestDateSerializationEntry = {
    source: string
    value: number
}

type RequestDateSerializationMetadata = {
    requestCreatedTime: RequestDateSerializationEntry
    requestApprovedTime: RequestDateSerializationEntry | null
    requestedStartTime: RequestDateSerializationEntry
    requestedEndTime: RequestDateSerializationEntry
}

const requestDateSerializationMetadata = Symbol('requestDateSerializationMetadata')

export interface StructuredRequestDetails {
    spaceRequestId: number
    user: User & {roleId: number}
    requestDates: {
        startDate: Dayjs
        endDate: Dayjs
    }
    location: RequiredLocation
    requirements: Requirements
    adminDetails: AdminDetails
    requestCreatedTime: Dayjs
    approvalDetails: {
        statusId: number
        statusCaption: string
        requestApprovedTime: Dayjs | null
    }
    readonly [requestDateSerializationMetadata]?: RequestDateSerializationMetadata
}

const localDateFormat = 'YYYY-MM-DDTHH:mm:ss.SSSZ'

function parseDate(value: string | null | undefined, field: string, nullable = false): Dayjs | null {
    if (value === null && nullable) return null

    if (typeof value !== 'string') {
        throw new Error(`${field} must be a valid date string.`)
    }

    const parsed = dayjs(value)
    if (!parsed.isValid()) {
        throw new Error(`${field} must be a valid date string.`)
    }
    return parsed
}

function toLocalDateString(value: Dayjs, field: string): string {
    if (!value.isValid()) {
        throw new Error(`${field} must be a valid date.`)
    }
    return value.format(localDateFormat)
}

function serializeFetchedDate(
    value: Dayjs | null,
    source: RequestDateSerializationEntry | null | undefined,
    field: string,
    nullable = false
): string | null {
    if (value === null && nullable) return null
    if (value === null) throw new Error(`${field} is required.`)
    if (!value.isValid()) throw new Error(`${field} must be a valid date.`)
    if (source && source.value === value.valueOf()) return source.source
    return toLocalDateString(value, field)
}

export function fromSpaceRequestDetails(json: SpaceRequestDetails): StructuredRequestDetails {
    const requestCreatedTime = parseDate(json.requestCreatedTime, 'Request creation time')!
    const requestApprovedTime = parseDate(json.requestApprovedTime, 'Request approval time', true)
    const startDate = parseDate(json.requestedStartTime, 'Request start time')!
    const endDate = parseDate(json.requestedEndTime, 'Request end time')!

    return {
        spaceRequestId: json.spaceRequestId,
        user: {
            userId: json.userId,
            name: json.name,
            email: json.email,
            role: json.roleCaption,
            roleId: json.roleId
        },
        requestDates: {startDate, endDate},
        location: {
            regionId: json.regionId,
            regionName: json.regionName,
            siteId: json.siteId,
            siteName: json.siteName,
            buildingId: json.buildingId,
            buildingName: json.buildingName
        },
        requirements: {
            couchRequired: json.couchRequired,
            sinkRequired: json.sinkRequired,
            additionalRequirements: json.additionalRequirements
        },
        adminDetails: {
            costCode: json.costCode,
            budgetHolderName: json.budgetHolderName,
            budgetHolderEmail: json.budgetHolderEmail
        },
        requestCreatedTime,
        approvalDetails: {
            statusId: json.statusId,
            statusCaption: json.statusCaption,
            requestApprovedTime
        },
        [requestDateSerializationMetadata]: {
            requestCreatedTime: {source: json.requestCreatedTime, value: requestCreatedTime.valueOf()},
            requestApprovedTime: json.requestApprovedTime === null ? null : {
                source: json.requestApprovedTime,
                value: requestApprovedTime!.valueOf()
            },
            requestedStartTime: {source: json.requestedStartTime, value: startDate.valueOf()},
            requestedEndTime: {source: json.requestedEndTime, value: endDate.valueOf()}
        }
    }
}

export function toSpaceRequestDetails(details: StructuredRequestDetails): SpaceRequestDetails {
    const source = details[requestDateSerializationMetadata]
    return {
        spaceRequestId: details.spaceRequestId,
        buildingId: details.location.buildingId,
        buildingName: details.location.buildingName,
        siteId: details.location.siteId,
        siteName: details.location.siteName,
        regionId: details.location.regionId,
        regionName: details.location.regionName,
        statusId: details.approvalDetails.statusId,
        statusCaption: details.approvalDetails.statusCaption,
        budgetHolderEmail: details.adminDetails.budgetHolderEmail,
        budgetHolderName: details.adminDetails.budgetHolderName,
        costCode: details.adminDetails.costCode,
        couchRequired: details.requirements.couchRequired,
        sinkRequired: details.requirements.sinkRequired,
        requestApprovedTime: serializeFetchedDate(
            details.approvalDetails.requestApprovedTime,
            source?.requestApprovedTime,
            'Request approval time',
            true
        ),
        requestCreatedTime: serializeFetchedDate(details.requestCreatedTime, source?.requestCreatedTime, 'Request creation time')!,
        requestedStartTime: serializeFetchedDate(details.requestDates.startDate, source?.requestedStartTime, 'Request start time')!,
        requestedEndTime: serializeFetchedDate(details.requestDates.endDate, source?.requestedEndTime, 'Request end time')!,
        userId: details.user.userId,
        name: details.user.name,
        email: details.user.email,
        roleId: details.user.roleId,
        roleCaption: details.user.role,
        additionalRequirements: details.requirements.additionalRequirements
    }
}

export function toNewSpaceRequest(draft: StructuredRequestDraft): NewSpaceRequest {
    const startDate = draft.requestDates.startDate
    const endDate = draft.requestDates.endDate

    if (startDate === null) throw new Error('Request start date is required.')
    if (!startDate.isValid()) throw new Error('Request start date must be valid.')
    if (endDate === null) throw new Error('Request end date is required.')
    if (!endDate.isValid()) throw new Error('Request end date must be valid.')
    if (endDate.isBefore(startDate)) throw new Error('Request end date must be on or after the start date.')
    if (endDate.valueOf() - startDate.valueOf() < 60_000) {
        throw new Error('Request duration must be at least one minute.')
    }

    const buildingId = draft.location.buildingId
    if (buildingId === null || !Number.isInteger(buildingId) || buildingId <= 0) {
        throw new Error('A building must be selected.')
    }

    if (!draft.adminDetails.costCode.trim()) throw new Error('Cost code is required.')
    if (!draft.adminDetails.budgetHolderName.trim()) throw new Error('Budget holder name is required.')
    const budgetHolderEmail = draft.adminDetails.budgetHolderEmail.trim()
    if (!budgetHolderEmail) throw new Error('Budget holder email is required.')
    if (!isValidEmailAddress(budgetHolderEmail)) throw new Error('Budget holder email must be valid.')

    return {
        costCode: draft.adminDetails.costCode,
        budgetHolderName: draft.adminDetails.budgetHolderName,
        budgetHolderEmail,
        buildingId,
        requestedStartTime: toLocalDateString(startDate, 'Request start date'),
        requestedEndTime: toLocalDateString(endDate, 'Request end date'),
        sinkRequired: draft.requirements.sinkRequired,
        couchRequired: draft.requirements.couchRequired,
        additionalRequirements: draft.requirements.additionalRequirements
    }
}