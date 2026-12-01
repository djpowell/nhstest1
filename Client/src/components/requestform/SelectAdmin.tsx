import {Table, TableBody, TableCell, TableRow, TextField} from "@mui/material";
import type {AdminDetails} from "../../models/spaceRequest.ts";

export type {AdminDetails} from "../../models/spaceRequest.ts";

interface SelectAdminProps {
    value: AdminDetails
    onChange: (value: AdminDetails) => void
}

export default function SelectAdmin({value, onChange}: SelectAdminProps) {
    const costCodeError = !value.costCode.trim()
    const budgetHolderNameError = !value.budgetHolderName.trim()
    const budgetHolderEmailError = !value.budgetHolderEmail.trim()

    return <Table>
        <TableBody>
            <TableRow>
                <TableCell component="th">Cost Code</TableCell>
                <TableCell component="td">
                    <TextField label="Cost Code"
                               required
                               error={costCodeError}
                               helperText={costCodeError ? "Cost code is required." : undefined}
                               value={value.costCode}
                               onChange={event => onChange({...value, costCode: event.target.value})}/>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Budget Holder Name</TableCell>
                <TableCell component="td">
                    <TextField label="Budget Holder Name"
                               required
                               error={budgetHolderNameError}
                               helperText={budgetHolderNameError ? "Budget holder name is required." : undefined}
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
                               error={budgetHolderEmailError}
                               helperText={budgetHolderEmailError ? "Budget holder email is required." : undefined}
                               value={value.budgetHolderEmail}
                               onChange={event => onChange({...value, budgetHolderEmail: event.target.value})}/>
                </TableCell>
            </TableRow>
        </TableBody>
    </Table>
}
