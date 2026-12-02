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
import DateFriendly from '../components/util/DateFriendly.tsx'

// TODO have a separate type for the minimal details shown on the requests list

function RequestTable({requests, administrator}: {requests: StructuredRequestDetails[], administrator: boolean}) {
    return <TableContainer>
        <Table>
            <TableHead sx={{'& .MuiTableCell-head': {fontWeight: 700}}}>
                <TableRow>
                    <TableCell>Status</TableCell>
                    {administrator && <TableCell>Requested by</TableCell>}
                    <TableCell>Request Created Time</TableCell>
                    <TableCell>Request Start Time</TableCell>
                    <TableCell>Request End Time</TableCell>
                    <TableCell></TableCell>
                </TableRow>
            </TableHead>
            <TableBody>
                {requests.map(request => (
                    <TableRow key={request.spaceRequestId}>
                        <TableCell>{request.approvalDetails.statusCaption}</TableCell>
                        {administrator && <TableCell>{request.user.name}</TableCell>}
                        <TableCell><DateFriendly date={request.requestCreatedTime} format="L LT" /></TableCell>
                        <TableCell><DateFriendly date={request.requestDates.startDate} format="L LT" /></TableCell>
                        <TableCell><DateFriendly date={request.requestDates.endDate} format="L LT" /></TableCell>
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
            <Typography component="h1" variant="h5" sx={{mb: 2}}>{status === 'all' ? 'Request History' : status === 'submitted' ? administrator ? 'Outstanding Requests' : 'Pending Requests' : 'Processed Requests'}</Typography>
            {loading &&
                <Typography>Loading...</Typography>}
            {error &&
                <Typography color="error">{error}</Typography>}
            {!loading && !error &&
                (requests.length === 0
                    ? <Typography>You have no {status === 'all' ? 'current' : status === 'submitted' ? administrator ? 'outstanding' : 'pending' : 'processed'} requests.</Typography>
                    : <RequestTable requests={requests} administrator={administrator} />)}
        </>
    )
}
