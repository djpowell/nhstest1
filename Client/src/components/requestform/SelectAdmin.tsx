import {TextField} from "@mui/material";
import {useState} from "react";
import {isValidEmailAddress} from "../../models/spaceRequest.ts";
import type {AdminDetails} from "../../models/spaceRequest.ts";
import {FormRow, FormRows} from "./FormRows.tsx";

export type {AdminDetails} from "../../models/spaceRequest.ts";

interface SelectAdminProps {
    value: AdminDetails
    onChange: (value: AdminDetails) => void
}

export default function SelectAdmin({value, onChange}: SelectAdminProps) {
    const [emailBlurred, setEmailBlurred] = useState(false)
    const emailError = emailBlurred && Boolean(value.budgetHolderEmail.trim()) && !isValidEmailAddress(value.budgetHolderEmail)

    return <FormRows>
            <FormRow label="Cost Code">
                    <TextField label="Cost Code"
                               sx={{width: 200, maxWidth: '100%'}}
                               slotProps={{htmlInput: {maxLength: 10}}}
                               required
                               value={value.costCode}
                               onChange={event => onChange({...value, costCode: event.target.value})}/>
            </FormRow>
            <FormRow label="Budget Holder Name">
                    <TextField label="Budget Holder Name"
                               sx={{width: 200, maxWidth: '100%'}}
                               slotProps={{htmlInput: {maxLength: 100}}}
                               required
                               value={value.budgetHolderName}
                               onChange={event => onChange({...value, budgetHolderName: event.target.value})}/>
            </FormRow>
            <FormRow label="Budget Holder Email">
                    <TextField label="Budget Holder Email"
                               sx={{width: 200, maxWidth: '100%'}}
                               slotProps={{htmlInput: {maxLength: 100}}}
                               type="email"
                               required
                               error={emailError}
                               helperText={emailError ? 'Budget holder email must be valid.' : undefined}
                               onBlur={() => setEmailBlurred(true)}
                               value={value.budgetHolderEmail}
                               onChange={event => onChange({...value, budgetHolderEmail: event.target.value})}/>
            </FormRow>
    </FormRows>
}
