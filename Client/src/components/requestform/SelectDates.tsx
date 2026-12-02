import {Typography} from "@mui/material";
import {DateTimePicker} from "@mui/x-date-pickers";
import type {User} from "../../api/user.ts";
import type {RequestDates} from "../../models/spaceRequest.ts";
import TimeDuration from "../util/TimeDuration.tsx";
import {FormRow, FormRows} from "./FormRows.tsx";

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

    return <FormRows>
            <FormRow label="Name">{user.name}</FormRow>
            <FormRow label="Email">{user.email}</FormRow>
            
            <FormRow label="Request Start Date">
                    <DateTimePicker
                        label="Start"
                        value={value.startDate}
                        onError={error => onValidationError('startDate', error !== null)}
                        slotProps={{textField: {required: true, sx: {maxWidth: '100%'}}}}
                        onChange={v => onChange({...value, startDate: v})}
                    />
            </FormRow>
            <FormRow label="Request End Date">
                    <DateTimePicker
                        label="End"
                        value={value.endDate}
                        minDateTime={value.startDate?.isValid() ? value.startDate : undefined}
                        onError={error => onValidationError('endDate', error !== null)}
                        slotProps={{textField: {required: true, sx: {maxWidth: '100%'}}}}
                        onChange={v => onChange({...value, endDate: v})}
                    />
            </FormRow>
            <FormRow label="Duration">
                    {invalidOrder
                        ? <Typography role="alert" color="error">Ensure that the end date is after the start date</Typography>
                        : <TimeDuration startDate={value.startDate} endDate={value.endDate}/>}
            </FormRow>
    </FormRows>
}