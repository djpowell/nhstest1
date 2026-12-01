import {Box, Container, Paper} from '@mui/material'
import type {ReactNode} from 'react'

export default function BottomActionBar({children}: {children: ReactNode}) {
    return (
        <>
            <Box aria-hidden="true" sx={{height: 'calc(68px + env(safe-area-inset-bottom, 0px))'}}/>
            <Paper elevation={4} sx={{position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 'appBar',
                pb: 'env(safe-area-inset-bottom, 0px)'}}>
                <Container sx={{height: 68, display: 'flex', alignItems: 'center', gap: 1, overflowX: 'auto',
                    '& > *': {flexShrink: 0}}}>
                    {children}
                </Container>
            </Paper>
        </>
    )
}