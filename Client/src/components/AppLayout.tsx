import { Alert, AppBar, Box, Button, Container, Link, Stack, Toolbar, Typography } from '@mui/material'
import { Link as RouterLink, Outlet, useNavigate } from 'react-router'
import { useState } from 'react'
import { useSession } from '../auth/SessionContext'

export default function AppLayout() {
    const { session, signOut } = useSession()
    const navigate = useNavigate()
    const [logoutError, setLogoutError] = useState(false)
    const [isSigningOut, setIsSigningOut] = useState(false)

    async function handleSignOut() {
        setLogoutError(false)
        setIsSigningOut(true)
        try {
            await signOut()
            navigate('/login', { replace: true })
        } catch {
            setLogoutError(true)
        } finally {
            setIsSigningOut(false)
        }
    }

    return (
        <>
            <AppBar position="fixed" color="default">
                <Toolbar>
                    <Box component="nav" aria-label="Main navigation" sx={{ width: '100%', minWidth: 0 }}>
                        <Stack direction="row" alignItems="center" spacing={2} sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={2} sx={{ flex: 1, minWidth: 0, overflowX: 'auto', whiteSpace: 'nowrap' }}>
                                <Link component={RouterLink} to="/">Launch</Link>
                                <Link component={RouterLink} to="/requests">Requests</Link>
                                <Link component={RouterLink} to="/requests/new">New request</Link>
                            </Stack>
                            <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0, ml: 'auto' }}>
                                {session.status === 'signedIn' ? (
                                    <>
                                        <Typography component="span" noWrap title={session.user.userName}
                                                    sx={{ maxWidth: { xs: '5rem', sm: '12rem' } }}>
                                            {session.user.userName}
                                        </Typography>
                                        <Button onClick={handleSignOut} disabled={isSigningOut}>Sign out</Button>
                                    </>
                                ) : <Link component={RouterLink} to="/login">Login</Link>}
                            </Stack>
                        </Stack>
                    </Box>
                </Toolbar>
            </AppBar>
            <Toolbar />
            <Container sx={{ py: 4 }}>
                {logoutError && <Alert severity="error" sx={{ mb: 2 }}>Could not sign out. Please try again.</Alert>}
                <Box component="main">
                    <Outlet />
                </Box>
            </Container>
        </>
    )
}
