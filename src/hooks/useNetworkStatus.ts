import { useState, useEffect } from 'react'

type NetworkStatus = 'online' | 'offline' | 'unknown'

export function useNetworkStatus() {
  const [status, setStatus] = useState<NetworkStatus>(() => {
    return typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline'
  })

  useEffect(() => {
    const handleOnline = () => setStatus('online')
    const handleOffline = () => setStatus('offline')

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return status
}
