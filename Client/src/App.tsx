import { useEffect, useState } from 'react'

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

  return <main><h1>Starter app</h1><p>{status}</p></main>
}
