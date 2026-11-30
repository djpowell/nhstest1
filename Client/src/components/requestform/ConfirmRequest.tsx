import {Box, Table, TableBody, TableCell, TableRow, TextField, Typography} from "@mui/material";

interface ConfirmRequestProps {
    agreementText: string
}

export default function ConfirmRequest({agreementText}: ConfirmRequestProps) {
    // TODO sort the layout of this, need a checkbox too
    return <>
        <Table>
            <TableBody>
                <TableRow>
                    <TableCell component="th">Confirmation</TableCell>
                    <TableCell component="td">
                        <TextField label="TODO"/>
                    </TableCell>
                </TableRow>
            </TableBody>
        </Table>
        <Box>
            <Box
                sx={{
                    maxHeight: 240,
                    overflowY: 'auto',
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    p: 2,
                }}
            >
                {/* TODO think about formatting later */}
                <Typography variant="body2">
                    { agreementText }
                </Typography>
            </Box>
        </Box>
    </>
}