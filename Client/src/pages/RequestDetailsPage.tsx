import {useEffect, useRef, useState} from 'react'
import {Button, Typography} from '@mui/material'
import {Link, useParams} from 'react-router'
import {decideRequest, fetchRequest, RequestDecisionError, type RequestDecision} from '../api/request.ts'
import type {User} from '../api/user.ts'
import RequestDetailsTable from '../components/RequestDetailsTable.tsx'
import {getRequestStatusCaption, type StructuredRequestDetails} from '../models/spaceRequest.ts'

export default function RequestDetailsPage({user}: {user: User}) {
    const [request, setRequest] = useState<StructuredRequestDetails>()
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState<{requestId: string; message: string} | null>(null)
    const [decisionError, setDecisionError] = useState<string | null>(null)
    const [isDeciding, setIsDeciding] = useState(false)
    const [reloadVersion, setReloadVersion] = useState(0)
    const isDecidingRef = useRef(false)
    const {requestId} = useParams()

    useEffect(() => {
        const controller = new AbortController()

        if (!requestId) {
            return () => controller.abort()
        }

        fetchRequest(requestId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setRequest(data)
                    setLoadError(null)
                    setLoading(false)
                }
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setLoadError({
                        requestId,
                        message: err instanceof Error ? err.message : 'Failed to load request'
                    })
                    setLoading(false)
                }
            })

        return () => controller.abort()
    }, [requestId, reloadVersion])

    const handleDecision = async (decision: RequestDecision) => {
        if (!requestId || isDecidingRef.current) return

        isDecidingRef.current = true
        setIsDeciding(true)
        setDecisionError(null)
        setLoadError(null)

        try {
            await decideRequest(requestId, decision)
            setRequest(undefined)
            setLoading(true)
            setReloadVersion(version => version + 1)
        } catch (decisionFailure) {
            if (decisionFailure instanceof RequestDecisionError && decisionFailure.status === 409) {
                setDecisionError(decisionFailure.message)
                setRequest(undefined)
                setLoading(true)
                setReloadVersion(version => version + 1)
            } else {
                setDecisionError(decisionFailure instanceof Error
                    ? decisionFailure.message
                    : `Failed to ${decision} the request. Please try again.`)
            }
        } finally {
            isDecidingRef.current = false
            setIsDeciding(false)
        }
    }

    const currentRequest = request?.spaceRequestId.toString() === requestId ? request : undefined
    const error = requestId
        ? loadError?.requestId === requestId ? loadError.message : null
        : 'Request ID is missing.'
    const isLoading = Boolean(requestId) && (loading || (!currentRequest && !error))
    const isAdministrator = user.roleId === 2
    const canDecide = isAdministrator && currentRequest?.approvalDetails.statusId === 1

    return (
        <>
            <Typography component="h1" variant="h4">Request Details</Typography>
            {isLoading && <Typography>Loading...</Typography>}
            {error && <Typography role="alert" color="error">{error}</Typography>}
            {decisionError && <Typography role="alert" color="error">{decisionError}</Typography>}
            {currentRequest && (isAdministrator
                ? <>
                    <RequestDetailsTable request={currentRequest} forApproval={true}/>
                    {canDecide && <>
                        <Button
                            variant="contained"
                            disabled={isDeciding || isLoading}
                            onClick={() => void handleDecision('accept')}
                        >Accept</Button>
                        <Button
                            variant="contained"
                            disabled={isDeciding || isLoading}
                            onClick={() => void handleDecision('reject')}
                        >Reject</Button>
                    </>}
                </>
                : <>
                    <Typography component="h2" variant="h6">Status</Typography>
                    <Typography role="status">{getRequestStatusCaption(
                        currentRequest.approvalDetails.statusId,
                        currentRequest.approvalDetails.statusCaption
                    )}</Typography>
                </>)}
            <Button component={Link} to="/requests" variant="contained">Return to requests</Button>
        </>
    )
}
