import { Alert, Box, Button, Container, Link, Stack, Typography } from '@mui/material'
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
        <Container sx={{ py: 4 }}>
            <Box component="nav" aria-label="Main navigation" sx={{ mb: 3 }}>
                <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
                    <Link component={RouterLink} to="/">Launch</Link>
                    {session.status === 'signedIn' ? (
                        <>
                            <Typography component="span">{session.user.userName}</Typography>
                            <Button onClick={handleSignOut} disabled={isSigningOut}>Sign out</Button>
                        </>
                    ) : <Link component={RouterLink} to="/login">Login</Link>}
                    <Link component={RouterLink} to="/requests">Requests</Link>
                    <Link component={RouterLink} to="/requests/new">New request</Link>
                </Stack>
            </Box>
            {logoutError && <Alert severity="error" sx={{ mb: 2 }}>Could not sign out. Please try again.</Alert>}
            <Box component="main">
                <Outlet />
            </Box>
        </Container>
    )
}
