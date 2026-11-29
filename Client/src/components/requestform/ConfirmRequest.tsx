import {Table, TableBody, TableCell, TableRow, TextField} from "@mui/material";

export default function ConfirmRequest() {
    return <Table>
        <TableBody>
            <TableRow>
                <TableCell component="th">Confirmation</TableCell>
                <TableCell component="td">
                    <TextField label="TODO"/>
                </TableCell>
            </TableRow>
        </TableBody>
    </Table>
}