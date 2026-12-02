import {Box, Typography} from "@mui/material";
import type {ReactNode} from "react";

export function FormRows({children}: {children: ReactNode}) {
    return <Box sx={{display: 'grid', gap: 2, width: '100%', minWidth: 0}}>{children}</Box>;
}

export function FormRow({label, children}: {label: string; children: ReactNode}) {
    return <Box sx={{display: 'grid', gridTemplateColumns: {xs: 'minmax(0, 1fr)', sm: '12rem minmax(0, 1fr)'}, gap: {xs: 1, sm: 2}, alignItems: 'start', minWidth: 0}}>
        <Typography sx={{overflowWrap: 'anywhere'}}>{label}</Typography>
        <Box sx={{minWidth: 0, overflowWrap: 'anywhere'}}>{children}</Box>
    </Box>;
}