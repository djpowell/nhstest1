import type {Dayjs} from "dayjs";
import {Table, TableBody, TableCell, TableRow} from "@mui/material";
import {DatePicker} from "@mui/x-date-pickers";
import type {User} from "../../api/user.ts";

export interface RequestDates {
    startDate: Dayjs | null
    endDate: Dayjs | null
}

interface SelectDatesProps {
    user: User
    value: RequestDates
    onChange: (value: RequestDates) => void
}

export default function SelectDates({user, value, onChange}: SelectDatesProps) {
    return <Table>
        <TableBody>
            <TableRow>
                <TableCell component="th">User Id</TableCell>
                <TableCell component="td">{user.userId}</TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Name</TableCell>
                <TableCell component="td">{user.userName}</TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Email</TableCell>
                <TableCell component="td">{user.email}</TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Role</TableCell>
                <TableCell component="td">{user.role}</TableCell>
            </TableRow>

            <TableRow>
                <TableCell component="th">Request Start Date</TableCell>
                <TableCell component="td">
                    <DatePicker
                        label="Start Date"
                        value={value.startDate}
                        maxDate={value.endDate?.isValid() ? value.endDate : undefined}
                        onChange={v => onChange({...value, startDate: v})}
                    />
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Request End Date</TableCell>
                <TableCell component="td">
                    <DatePicker
                        label="End Date"
                        value={value.endDate}
                        minDate={value.startDate?.isValid() ? value.startDate : undefined}
                        onChange={v => onChange({...value, endDate: v})}
                    />
                </TableCell>
            </TableRow>
        </TableBody>
    </Table>
}