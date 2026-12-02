import {Checkbox, FormControlLabel, TextField} from "@mui/material";
import type {Requirements} from "../../models/spaceRequest.ts";
import {FormRow, FormRows} from "./FormRows.tsx";

export type {Requirements} from "../../models/spaceRequest.ts";

interface SelectRequirementsProps {
    value: Requirements
    onChange: (value: Requirements) => void
}

export default function SelectRequirements({value, onChange}: SelectRequirementsProps) {
    return <FormRows>
            <FormRow label="Sink Required">
                    <FormControlLabel sx={{m: 0, maxWidth: '100%'}} control={<Checkbox defaultChecked 
                                                         checked={value.sinkRequired}
                                                         onChange={e => onChange({...value, sinkRequired: e.target.checked})}/>} label="Sink Required"/>
            </FormRow>
            <FormRow label="Clinical Couch Required">
                    <FormControlLabel sx={{m: 0, maxWidth: '100%'}} control={<Checkbox defaultChecked
                                                         checked={value.couchRequired}
                                                         onChange={e => onChange({...value, couchRequired: e.target.checked})}/>} label="Clinical Couch Required"/>
            </FormRow>
            <FormRow label="Additional Requirements">
                    <TextField
                        label="Additional Requirements"
                        multiline
                        fullWidth
                        value={value.additionalRequirements}
                        onChange={e => onChange({...value, additionalRequirements: e.target.value})}
                        minRows={3}
                        maxRows={8}
                    />
            </FormRow>
    </FormRows>
}