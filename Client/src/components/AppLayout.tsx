import { Box, Container, Link, Stack } from '@mui/material'
import { Link as RouterLink, Outlet } from 'react-router'

export default function AppLayout() {
    return (
        <Container sx={{ py: 4 }}>
            <Box component="nav" aria-label="Main navigation" sx={{ mb: 3 }}>
                <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
                    <Link component={RouterLink} to="/">Launch</Link>
                    <Link component={RouterLink} to="/login">Login</Link>
                    <Link component={RouterLink} to="/requests">Requests</Link>
                    <Link component={RouterLink} to="/requests/new">New request</Link>
                </Stack>
            </Box>
            <Box component="main">
                <Outlet />
            </Box>
        </Container>
    )
}
