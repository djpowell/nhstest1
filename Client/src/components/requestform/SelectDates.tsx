import type {Dayjs} from "dayjs";
import {useState} from "react";
import {Table, TableBody, TableCell, TableRow} from "@mui/material";
import {DatePicker} from "@mui/x-date-pickers";
import type {User} from "../../api/user.ts";

interface SelectDatesParams {
    user: User;
    startDate: Dayjs | null;
    endDate: Dayjs | null;
    onStartDateChanged: (newValue: Dayjs | null) => void;
    onEndDateChanged: (newValue: Dayjs | null) => void;
}

export default function SelectDates(props: SelectDatesParams) {
    return <Table>
        <TableBody>
            <TableRow>
                <TableCell component="th">User Id</TableCell>
                <TableCell component="td">{props.user.userId}</TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Name</TableCell>
                <TableCell component="td">{props.user.userName}</TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Email</TableCell>
                <TableCell component="td">{props.user.email}</TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Role</TableCell>
                <TableCell component="td">{props.user.role}</TableCell>
            </TableRow>

            <TableRow>
                <TableCell component="th">Request Start Date</TableCell>
                <TableCell component="td">
                    <DatePicker
                        label="Start Date"
                        value={props.startDate}
                        maxDate={props.endDate?.isValid() ? props.endDate : undefined}
                        onChange={props.onStartDateChanged}
                    />
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Request End Date</TableCell>
                <TableCell component="td">
                    <DatePicker
                        label="End Date"
                        value={props.endDate}
                        minDate={props.startDate?.isValid() ? props.startDate : undefined}
                        onChange={props.onEndDateChanged}
                    />
                </TableCell>
            </TableRow>
        </TableBody>
    </Table>
}