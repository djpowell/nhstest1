import {Checkbox, FormControlLabel, Table, TableBody, TableCell, TableRow, TextField} from "@mui/material";

export interface Requirements {
    couchRequired: boolean
    sinkRequired: boolean
    additionalRequirements: string | null
}

interface SelectRequirementsProps {
    value: Requirements
    onChange: (value: Requirements) => void
}

export default function SelectRequirements({value, onChange}: SelectRequirementsProps) {
    return <Table>
        <TableBody>
            <TableRow>
                <TableCell component="th">Sink Required</TableCell>
                <TableCell component="td">
                    <FormControlLabel control={<Checkbox defaultChecked 
                                                         checked={value.sinkRequired}
                                                         onChange={e => onChange({...value, sinkRequired: e.target.checked})}/>} label="Sink Required"/>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Clinical Couch Required</TableCell>
                <TableCell component="td">
                    <FormControlLabel control={<Checkbox defaultChecked
                                                         checked={value.couchRequired}
                                                         onChange={e => onChange({...value, couchRequired: e.target.checked})}/>} label="Clinical Couch Required"/>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Additional Requirements</TableCell>
                <TableCell component="td">
                    <TextField
                        label="Additional Requirements"
                        multiline
                        value={value.additionalRequirements}
                        onChange={e => onChange({...value, additionalRequirements: e.target.value})}
                        minRows={3}
                        maxRows={8}
                    />
                </TableCell>
            </TableRow>
        </TableBody>
    </Table>
}