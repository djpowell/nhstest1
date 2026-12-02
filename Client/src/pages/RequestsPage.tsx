import {useEffect, useState} from 'react'
import {Button, 
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography
} from '@mui/material'
import {fetchRequests, type RequestListStatus} from '../api/requests'
import type {StructuredRequestDetails} from '../models/spaceRequest.ts'
import {Link} from 'react-router'

// TODO have a separate type for the minimal details shown on the requests list

function RequestTable({requests}: {requests: StructuredRequestDetails[]}) {
    return <TableContainer>
        <Table>
            <TableHead>
                <TableRow>
                    <TableCell>Requested From</TableCell>
                    <TableCell>Requested To</TableCell>
                    <TableCell></TableCell>
                </TableRow>
            </TableHead>
            <TableBody>
                {requests.map(request => (
                    <TableRow key={request.spaceRequestId}>
                        <TableCell>{request.adminDetails.costCode}</TableCell>
                        <TableCell>{request.user.userId}</TableCell>
                        <TableCell>
                            <Button variant="contained" component={Link} to={`/requests/${request.spaceRequestId}`}>View</Button>
                        </TableCell>
                    </TableRow>))
                }
            </TableBody>
        </Table>
    </TableContainer>;
}

export default function RequestsPage({status = 'all', administrator = false}: {status?: RequestListStatus, administrator?: boolean}) {
    const [requests, setRequests] = useState<StructuredRequestDetails[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const controller = new AbortController()

        fetchRequests(controller.signal, status, administrator && status !== 'all' ? 'all' : 'mine')
            .then(data => {
                if (!controller.signal.aborted) setRequests(data)
            })
            .catch(err => {
                if (!controller.signal.aborted) {
                    setError(err instanceof Error ? err.message : 'Failed to load requests')
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false)
            })

        return () => controller.abort()
    }, [status, administrator])

    return (
        <>
            <Typography component="h1" variant="h4">{status === 'all' ? 'All Requests' : status === 'submitted' ? 'Pending Requests' : 'Processed Requests'}</Typography>
            {loading &&
                <Typography>Loading...</Typography>}
            {error &&
                <Typography color="error">{error}</Typography>}
            {!loading && !error &&
                (requests.length === 0
                    ? <Typography>You have no {status === 'all' ? 'current' : status === 'submitted' ? 'pending' : 'processed'} requests.</Typography>
                    : <RequestTable requests={requests} />)}
        </>
    )
}
