import {Table, TableBody, TableCell, TableRow, Typography} from "@mui/material";
import {DateTimePicker} from "@mui/x-date-pickers";
import type {User} from "../../api/user.ts";
import type {RequestDates} from "../../models/spaceRequest.ts";
import TimeDuration from "../util/TimeDuration.tsx";

export type {RequestDates} from "../../models/spaceRequest.ts";

interface SelectDatesProps {
    user: User
    value: RequestDates
    onChange: (value: RequestDates) => void
    onValidationError: (field: 'startDate' | 'endDate', hasError: boolean) => void
}

export default function SelectDates({user, value, onChange, onValidationError}: SelectDatesProps) {
    const invalidOrder = value.startDate?.isValid() && value.endDate?.isValid() &&
        !value.endDate.isAfter(value.startDate)

    return <Table>
        <TableBody>
            <TableRow>
                <TableCell component="th">Name</TableCell>
                <TableCell component="td">{user.name}</TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Email</TableCell>
                <TableCell component="td">{user.email}</TableCell>
            </TableRow>
            
            <TableRow>
                <TableCell component="th">Request Start Date</TableCell>
                <TableCell component="td">
                    <DateTimePicker
                        label="Start"
                        value={value.startDate}
                        maxDateTime={value.endDate?.isValid() ? value.endDate : undefined}
                        onError={error => onValidationError('startDate', error !== null)}
                        slotProps={{textField: {required: true}}}
                        // it is assumed that most requests will be for a single day,
                        // so when the start date is changed, we update the end date to
                        // be the same date as the start
                        onChange={v => onChange({...value, startDate: v, endDate: v})}
                    />
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Request End Date</TableCell>
                <TableCell component="td">
                    <DateTimePicker
                        label="End"
                        value={value.endDate}
                        minDateTime={value.startDate?.isValid() ? value.startDate : undefined}
                        onError={error => onValidationError('endDate', error !== null)}
                        slotProps={{textField: {required: true}}}
                        onChange={v => onChange({...value, endDate: v})}
                    />
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Duration</TableCell>
                <TableCell component="td">
                    {invalidOrder
                        ? <Typography role="alert" color="error">Ensure that the end date is after the start date</Typography>
                        : <TimeDuration startDate={value.startDate} endDate={value.endDate}/>}
                </TableCell>
            </TableRow>
        </TableBody>
    </Table>
}