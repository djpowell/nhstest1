import {Table, TableBody, TableCell, TableContainer, TableRow} from "@mui/material";
import DateFriendly from "./util/DateFriendly.tsx";
import TimeDuration from "./util/TimeDuration.tsx";
import {type StructuredRequestDetails, type StructuredRequestDraft} from "../models/spaceRequest.ts";

type RequestDetailsTableProps = {
    request: StructuredRequestDraft | StructuredRequestDetails
    forApproval: boolean
}

export default function RequestDetailsTable({request, forApproval}: RequestDetailsTableProps) {
    const adminDetails = forApproval && 'approvalDetails' in request ? request : null

    return <TableContainer sx={{width: 'fit-content', maxWidth: '100%', overflowX: 'auto'}}>
        <Table sx={{width: 'max-content'}}>
            <TableBody>
                <TableRow>
                    <TableCell component="th" scope="row">Requested by</TableCell>
                    <TableCell component="th" scope="row">{request.user.name}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Region</TableCell>
                    <TableCell component="th" scope="row">{request.location.regionName}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Site</TableCell>
                    <TableCell component="th" scope="row">{request.location.siteName}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Building</TableCell>
                    <TableCell component="th" scope="row">{request.location.buildingName}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Requested Start Time</TableCell>
                    <TableCell component="th" scope="row"><DateFriendly date={request.requestDates.startDate}/></TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Requested End Time</TableCell>
                    <TableCell component="th" scope="row"><DateFriendly
                        date={request.requestDates.endDate}/></TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Duration</TableCell>
                    <TableCell component="th" scope="row"><TimeDuration startDate={request.requestDates.startDate}
                                                                        endDate={request.requestDates.endDate}/></TableCell>
                </TableRow>
                <TableRow>
                    {/* TODO rendering of booleans */}
                    <TableCell component="th" scope="row">Sink Required</TableCell>
                    <TableCell component="th" scope="row">{request.requirements.sinkRequired ? 'Yes' : 'No'}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Couch Required</TableCell>
                    <TableCell component="th" scope="row">{request.requirements.couchRequired ? 'Yes' : 'No'}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Additional Requirements</TableCell>
                    <TableCell component="th" scope="row">{request.requirements.additionalRequirements}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Cost Code</TableCell>
                    <TableCell component="th" scope="row">{request.adminDetails.costCode}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Budget Holder Name</TableCell>
                    <TableCell component="th" scope="row">{request.adminDetails.budgetHolderName}</TableCell>
                </TableRow>
                <TableRow>
                    <TableCell component="th" scope="row">Budget Holder Email</TableCell>
                    <TableCell component="th" scope="row">{request.adminDetails.budgetHolderEmail}</TableCell>
                </TableRow>

                {adminDetails &&
                    <>
                        <TableRow>
                            <TableCell component="th" scope="row">Request ID</TableCell>
                            <TableCell component="th" scope="row">{adminDetails.spaceRequestId}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell component="th" scope="row">Request Created Time</TableCell>
                            <TableCell component="th" scope="row"><DateFriendly date={adminDetails.requestCreatedTime}/></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell component="th" scope="row">Request Approved Time</TableCell>
                            <TableCell component="th" scope="row"><DateFriendly date={adminDetails.approvalDetails.requestApprovedTime}/></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell component="th" scope="row">Status</TableCell>
                            <TableCell component="th" scope="row" role="status">{adminDetails.approvalDetails.statusCaption}</TableCell>
                        </TableRow>
                    </>
                }
            </TableBody>
        </Table>
    </TableContainer>;
}