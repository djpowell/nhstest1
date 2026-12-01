import {Button, Typography} from '@mui/material'
import {fetchRequest} from "../api/request.ts";
import type {StructuredRequestDetails} from "../models/spaceRequest.ts";
import {useEffect, useState} from "react";
import {useParams} from "react-router";
import RequestDetailsTable from "../components/RequestDetailsTable.tsx";


export default function RequestDetailsPage() {
    const [request, setRequest] = useState<StructuredRequestDetails>()
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const { requestId } = useParams();

    useEffect(() => {
        const controller = new AbortController()

        if (!requestId) return; // TODO handle
        
        fetchRequest(requestId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setRequest(data)
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setError(err instanceof Error ? err.message : 'Failed to load request')
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false)
            })

        return () => controller.abort()
    }, [requestId])

    return (
        <>
            <Typography component="h1" variant="h4">Request Details</Typography>
            <Typography>TODO</Typography>
            {loading &&
                <Typography>Loading...</Typography>}
            {error &&
                <Typography color="error">{error}</Typography>}
            {request &&
                <>
                    <RequestDetailsTable request={request} forApproval={true} />
                    <Button variant="contained">Approve</Button> {/*TODO*/}
                </>
            }
            
        </>
    )
}
