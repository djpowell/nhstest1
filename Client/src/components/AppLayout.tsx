import { Alert, AppBar, Box, Button, Container, Link, Stack, Toolbar, Typography } from '@mui/material'
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useState } from 'react'
import { useSession } from '../auth/SessionContext'

export default function AppLayout() {
    const { session, signOut } = useSession()
    const navigate = useNavigate()
    const { pathname } = useLocation()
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
                <Toolbar sx={{ bgcolor: 'primary.main', color: 'primary.contrastText' }}>
                    <Typography component="div" variant="h4">MPFT Clinic Space</Typography>
                    {session.status === 'signedIn' && (
                        <Typography component="div" sx={{ ml: 'auto', pl: 2, textAlign: 'right' }}>
                            {session.user.role === 'Administrator'
                                ? 'Administer Clinical Space Request Approvals'
                                : 'Request Clinical Spaces'}
                        </Typography>
                    )}
                </Toolbar>
                {pathname !== '/login' && <Toolbar>
                    <Box component="nav" aria-label="Main navigation" sx={{ width: '100%', minWidth: 0 }}>
                        <Stack direction="row" spacing={2} sx={{ minWidth: 0, alignItems: 'center' }}>
                            <Stack direction="row" spacing={2} sx={{ flex: 1, minWidth: 0, overflowX: 'auto', whiteSpace: 'nowrap' }}>
                                {[
                                    ...(session.status === 'signedIn' && session.user.role === 'Requester'
                                        ? [{ to: '/requests/new', label: 'New request' }] : []),
                                    { to: '/requests/pending', label: session.status === 'signedIn' && session.user.role === 'Requester' ? 'My Pending Requests' : session.status === 'signedIn' && session.user.role === 'Administrator' ? 'Outstanding Requests' : 'Pending Requests' },
                                    { to: '/requests/processed', label: session.status === 'signedIn' && session.user.role === 'Requester' ? 'My Processed Requests' : 'Processed Requests' },
                                    { to: '/requests', label: session.status === 'signedIn' && session.user.role === 'Requester' ? 'My Requests' : 'Request History' },
                                ].map(({ to, label }) => to === '/requests/new' ? (
                                    <Button key={to} component={RouterLink} to={to} variant="contained"
                                            aria-current={pathname === to ? 'page' : undefined}
                                            sx={pathname === to ? { textDecoration: 'underline', textDecorationThickness: '3px', textUnderlineOffset: '4px' } : undefined}>
                                        {label}
                                    </Button>
                                ) : (
                                    <Button key={to} component={RouterLink} to={to} variant="text"
                                            aria-current={pathname === to || (pathname === '/' && to === '/requests/pending') ? 'page' : undefined}
                                            sx={pathname === to || (pathname === '/' && to === '/requests/pending') ? { fontWeight: 700, textDecoration: 'underline', textDecorationThickness: '3px', textUnderlineOffset: '4px' } : undefined}>
                                        {label}
                                    </Button>
                                ))}
                            </Stack>
                            <Stack direction="row" spacing={1} sx={{ flexShrink: 0, ml: 'auto', alignItems: 'center' }}>
                                {session.status === 'signedIn' ? (
                                    <>
                                        <Stack spacing={0} sx={{ minWidth: 0, maxWidth: { xs: '5rem', sm: '12rem' } }}>
                                            <Typography component="span" variant="subtitle2" noWrap title={session.user.name}
                                                        sx={{ fontWeight: 600, lineHeight: 1.2 }}>
                                                {session.user.name}
                                            </Typography>
                                            <Typography component="span" variant="caption" noWrap title={`Role: ${session.user.role}`}
                                                        sx={{ color: 'text.secondary', lineHeight: 1.2 }}>
                                                Role: {session.user.role}
                                            </Typography>
                                        </Stack>
                                        <Button onClick={handleSignOut} disabled={isSigningOut}>Sign out</Button>
                                    </>
                                ) : <Link component={RouterLink} to="/login">Login</Link>}
                            </Stack>
                        </Stack>
                    </Box>
                </Toolbar>}
            </AppBar>
            <Toolbar />
            {pathname !== '/login' && <Toolbar />}
            <Container sx={{ py: 4 }}>
                {logoutError && <Alert severity="error" sx={{ mb: 2 }}>Could not sign out. Please try again.</Alert>}
                <Box component="main">
                    <Outlet />
                </Box>
            </Container>
        </>
    )
}
