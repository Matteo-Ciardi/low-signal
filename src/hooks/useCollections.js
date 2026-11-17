import { useState, useEffect, useCallback } from 'react'
import api from '@/services/api'
import { expectArray, getApiErrorMessage } from '@/services/errors'

/**
 * Lista delle collezioni (stesso pattern di useProducts: effetto con flag
 * `cancelled`, nessun setState sincrono dentro l'effetto).
 */
export function useCollections() {
  const [collections, setCollections] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      try {
        const response = await api.get('/api/collections')
        if (cancelled) return
        setCollections(expectArray(response.data))
        setError(null)
      } catch (err) {
        if (cancelled) return
        console.error('Errore durante il caricamento delle collezioni:', err)
        setError(getApiErrorMessage(err, 'Impossibile caricare le collezioni.'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [reload])

  const refetch = useCallback(() => {
    setLoading(true)
    setError(null)
    setReload((value) => value + 1)
  }, [])

  return { collections, loading, error, refetch }
}
