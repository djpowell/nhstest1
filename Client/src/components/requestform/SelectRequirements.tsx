import {Checkbox, FormControlLabel, Table, TableBody, TableCell, TableRow, TextField} from "@mui/material";

export default function SelectRequirements() {
    return <Table>
        <TableBody>
            <TableRow>
                <TableCell component="th">Sink Required</TableCell>
                <TableCell component="td">
                    <FormControlLabel control={<Checkbox defaultChecked/>} label="Sink Required"/>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Clinical Couch Required</TableCell>
                <TableCell component="td">
                    <FormControlLabel control={<Checkbox defaultChecked/>} label="Clinical Couch Required"/>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Additional Requirements</TableCell>
                <TableCell component="td">
                    <TextField
                        label="Additional Requirements"
                        multiline
                        minRows={3}
                        maxRows={8}
                    />
                </TableCell>
            </TableRow>
        </TableBody>
    </Table>
}