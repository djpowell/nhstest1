import { Alert, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { LoginRequestError } from '../api/user'
import { useSession } from '../auth/SessionContext'

export default function LoginPage() {
    const { session, signIn } = useSession()
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        const normalizedEmail = email.trim()
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            setError('Enter a valid email address.')
            return
        }
        if (!password) {
            setError('Enter your password.')
            return
        }

        setError(null)
        setIsSubmitting(true)
        try {
            await signIn(normalizedEmail, password)
            navigate('/', { replace: true })
        } catch (signInError) {
            setError(signInError instanceof LoginRequestError
                ? signInError.message
                : 'Unable to sign in right now. Please try again.')
        } finally {
            setIsSubmitting(false)
        }
    }

    if (session.status === 'loading') {
        return <CircularProgress aria-label="Checking session" />
    }
    if (session.status === 'signedIn') {
        return <Navigate to="/" replace />
    }

    return (
        <Stack spacing={4} sx={{ maxWidth: 420, mx: 'auto', mt: 4 }}>
            <Typography>
                MPFT Clinic Space is a service that allows users to submit requests for clinical spaces, and for administrators to approve requests.
            </Typography>
            <Stack component="form" aria-label="Sign in" spacing={2} onSubmit={handleSubmit} noValidate>
                <Typography component="h1" variant="h5">Sign in</Typography>
                {error && <Alert severity="error">{error}</Alert>}
                <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    slotProps={{ htmlInput: { maxLength: 100 } }}
                    required
                    fullWidth
                    value={email}
                    onChange={event => setEmail(event.target.value)}
                />
                <TextField
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    required
                    fullWidth
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                />
                <Button type="submit" variant="contained" disabled={isSubmitting}>
                    {isSubmitting ? 'Signing in…' : 'Sign in'}
                </Button>
            </Stack>
        </Stack>
    )
}
