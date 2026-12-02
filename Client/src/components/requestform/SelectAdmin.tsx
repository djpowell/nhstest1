import {Table, TableBody, TableCell, TableRow, TextField} from "@mui/material";
import {useState} from "react";
import {isValidEmailAddress} from "../../models/spaceRequest.ts";
import type {AdminDetails} from "../../models/spaceRequest.ts";

export type {AdminDetails} from "../../models/spaceRequest.ts";

interface SelectAdminProps {
    value: AdminDetails
    onChange: (value: AdminDetails) => void
}

export default function SelectAdmin({value, onChange}: SelectAdminProps) {
    const [emailBlurred, setEmailBlurred] = useState(false)
    const emailError = emailBlurred && Boolean(value.budgetHolderEmail.trim()) && !isValidEmailAddress(value.budgetHolderEmail)

    return <Table>
        <TableBody>
            <TableRow>
                <TableCell component="th">Cost Code</TableCell>
                <TableCell component="td">
                    <TextField label="Cost Code"
                               sx={{width: 200, maxWidth: '100%'}}
                               required
                               value={value.costCode}
                               onChange={event => onChange({...value, costCode: event.target.value})}/>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Budget Holder Name</TableCell>
                <TableCell component="td">
                    <TextField label="Budget Holder Name"
                               sx={{width: 200, maxWidth: '100%'}}
                               required
                               value={value.budgetHolderName}
                               onChange={event => onChange({...value, budgetHolderName: event.target.value})}/>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Budget Holder Email</TableCell>
                <TableCell component="td">
                    <TextField label="Budget Holder Email"
                               sx={{width: 200, maxWidth: '100%'}}
                               type="email"
                               required
                               error={emailError}
                               helperText={emailError ? 'Budget holder email must be valid.' : undefined}
                               onBlur={() => setEmailBlurred(true)}
                               value={value.budgetHolderEmail}
                               onChange={event => onChange({...value, budgetHolderEmail: event.target.value})}/>
                </TableCell>
            </TableRow>
        </TableBody>
    </Table>
}
