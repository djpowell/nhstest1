import {Table, TableBody, TableCell, TableRow, TextField} from "@mui/material";

export default function SelectAdmin() {
    return <Table>
        <TableBody>
            <TableRow>
                <TableCell component="th">Cost Code</TableCell>
                <TableCell component="td">
                    <TextField label="Cost Code"/>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Budget Holder Name</TableCell>
                <TableCell component="td">
                    <TextField label="Budget Holder Name"/>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell component="th">Budget Holder Email</TableCell>
                <TableCell component="td">
                    <TextField label="Budget Holder Email"/>
                </TableCell>
            </TableRow>
        </TableBody>
    </Table>
}