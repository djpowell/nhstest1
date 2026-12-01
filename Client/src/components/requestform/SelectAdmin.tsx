import {Table, TableBody, TableCell, TableRow, TextField} from "@mui/material";
import type {AdminDetails} from "../../models/spaceRequest.ts";

export type {AdminDetails} from "../../models/spaceRequest.ts";

interface SelectAdminProps {
    value: AdminDetails
    onChange: (value: AdminDetails) => void
}

export default function SelectAdmin({value, onChange}: SelectAdminProps) {
    return <Table>
        <TableBody>
            <TableRow>
                <TableCell component="th">Cost Code</TableCell>
                <TableCell component="td">
                    <TextField label="Cost Code"
                               required
                               value={value.costCode}
                               onChange={event => onChange({...value, costCode: event.target.value})}/>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Budget Holder Name</TableCell>
                <TableCell component="td">
                    <TextField label="Budget Holder Name"
                               required
                               value={value.budgetHolderName}
                               onChange={event => onChange({...value, budgetHolderName: event.target.value})}/>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Budget Holder Email</TableCell>
                <TableCell component="td">
                    <TextField label="Budget Holder Email"
                               type="email"
                               required
                               helperText="Enter an email address such as name@example.com."
                               value={value.budgetHolderEmail}
                               onChange={event => onChange({...value, budgetHolderEmail: event.target.value})}/>
                </TableCell>
            </TableRow>
        </TableBody>
    </Table>
}
