import {useEffect, useRef, useState} from 'react'
import {Box, Button, SvgIcon, Typography} from '@mui/material'
import {Link, useParams} from 'react-router'
import {decideRequest, fetchRequest, RequestDecisionError, type RequestDecision} from '../api/request.ts'
import type {User} from '../api/user.ts'
import BottomActionBar from '../components/BottomActionBar.tsx'
import RequestDetailsTable from '../components/RequestDetailsTable.tsx'
import type {StructuredRequestDetails} from '../models/spaceRequest.ts'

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
            {currentRequest && <RequestDetailsTable request={currentRequest} forApproval={true}/>}
            <BottomActionBar>
                <Box sx={{display: 'grid', gridTemplateColumns: 'minmax(max-content, 1fr) auto minmax(max-content, 1fr)',
                    alignItems: 'center', width: '100%', minWidth: 'max-content'}}>
                    <Box><Button component={Link} to="/requests" variant="outlined">Return to requests</Button></Box>
                    {canDecide && <Box sx={{display: 'flex', gap: 2}}>
                        <Button
                            variant="contained"
                            startIcon={<SvgIcon><path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></SvgIcon>}
                            disabled={isDeciding || isLoading}
                            onClick={() => void handleDecision('accept')}
                        >Accept</Button>
                        <Button
                            variant="contained"
                            startIcon={<SvgIcon><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></SvgIcon>}
                            disabled={isDeciding || isLoading}
                            onClick={() => void handleDecision('reject')}
                        >Reject</Button>
                    </Box>}
                </Box>
            </BottomActionBar>
        </>
    )
}
