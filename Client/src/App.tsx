import { useEffect, useState } from 'react'
import {Container, Typography} from "@mui/material";

export default function App() {
  const [status, setStatus] = useState('Loading...')

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/status', { signal: controller.signal })
        .then(response => {
          if (!response.ok) throw new Error('API request failed')
          return response.json() as Promise<{ message: string }>
        })
        .then(data => setStatus(data.message))
        .catch(() => {
          if (!controller.signal.aborted) setStatus('Unable to reach the API.')
        })
    return () => controller.abort()
  }, [])

    return (
        <Container component="main" sx={{ py: 4 }}>
            <Typography component="h1" variant="h4">Starter app</Typography>
            <Typography>{status}</Typography>
        </Container>
    )
}
