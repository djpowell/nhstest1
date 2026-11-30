import {Button, Table, TableBody, TableCell, TableContainer, TableRow, Typography} from '@mui/material'
import {fetchRequest, type SpaceRequestDetails} from "../api/request.ts";
import {useEffect, useState} from "react";
import {useParams} from "react-router";


export function RequestDetailsTable({request}: {request : SpaceRequestDetails}) {
    return <TableContainer sx={{ width: 'fit-content', maxWidth: '100%', overflowX: 'auto' }}>
        <Table sx={{ width: 'max-content' }}>
            <TableBody>
                <TableRow>
                    <TableCell component="th" scope="row">Request Id</TableCell> 
                    <TableCell component="th" scope="row">{request.spaceRequestId}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Requested by</TableCell> 
                    <TableCell component="th" scope="row">{request.name}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Budget Holder Name</TableCell> 
                    <TableCell component="th" scope="row">{request.budgetHolderName}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Budget Holder Email</TableCell> 
                    <TableCell component="th" scope="row">{request.budgetHolderEmail}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Building Id</TableCell> 
                    <TableCell component="th" scope="row">{request.buildingId}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Requested Start Time</TableCell> 
                    <TableCell component="th" scope="row">{request.requestedStartTime}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Requested End Time</TableCell> 
                    <TableCell component="th" scope="row">{request.requestedEndTime}</TableCell>
                </TableRow>
                <TableRow>
                    {/* TODO rendering of booleans */}
                    <TableCell component="th" scope="row">Sink Required</TableCell>
                    <TableCell component="th" scope="row">{request.sinkRequired ? 'Yes' : 'No'}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Couch Required</TableCell> 
                    <TableCell component="th" scope="row">{request.couchRequired ? 'Yes' : 'No'}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Status</TableCell> 
                    <TableCell component="th" scope="row">{request.statusCaption}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Request Created Time</TableCell> 
                    <TableCell component="th" scope="row">{request.requestCreatedTime}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Request Approved Time</TableCell> 
                    <TableCell component="th" scope="row">{request.requestApprovedTime}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Additional Requirements</TableCell> 
                    <TableCell component="th" scope="row">{request.additionalRequirements}</TableCell>
                </TableRow>
            </TableBody>
        </Table>
    </TableContainer>;
}


export default function RequestDetailsPage() {
    const [request, setRequest] = useState<SpaceRequestDetails>()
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
                    <RequestDetailsTable request={request} />
                    <Button variant="contained">Approve</Button> {/*TODO*/}
                </>
            }
            
        </>
    )
}
