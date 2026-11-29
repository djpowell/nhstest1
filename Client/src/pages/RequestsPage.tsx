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
import {fetchRequests} from '../api/requests'
import type {SpaceRequest} from "../api/request.ts";

export default function RequestsPage() {
    const [requests, setRequests] = useState<SpaceRequest[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const controller = new AbortController()

        fetchRequests(controller.signal)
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
    }, [])

    return (
        <>
            <Typography component="h1" variant="h4">Requests</Typography>
            {loading && <Typography>Loading...</Typography>}
            {error && <Typography color="error">{error}</Typography>}
            {!loading && !error && requests.map(request => (
                <Typography key={request.spaceRequestId}>
                    Request {request.spaceRequestId}: {request.costCode}
                </Typography>
            ))}

            <TableContainer>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Requested From</TableCell>
                            <TableCell>Requested To</TableCell>
                            <TableCell></TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        <TableRow>
                            <TableCell>Cost Code</TableCell>
                            <TableCell>Request ID</TableCell>
                            <TableCell>
                                <Button variant="contained">Edit</Button>
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </TableContainer>


        </>
    )
}
