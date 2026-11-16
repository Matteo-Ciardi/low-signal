import { useState, useEffect, useCallback } from 'react'
import api from '@/services/api'
import { expectArray, getApiErrorMessage } from '@/services/errors'

/**
 * Lista dei prodotti.
 *
 * Il fetch vive in un'effetto con flag `cancelled` (niente setState dopo
 * l'unmount) e NON esegue setState sincroni dentro l'effetto: il reset di
 * loading/error durante un refetch avviene nell'handler `refetch`, che è un
 * evento utente.
 */
export function useProducts() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      try {
        const response = await api.get('/products')
        if (cancelled) return
        setProducts(expectArray(response.data))
        setError(null)
      } catch (err) {
        if (cancelled) return
        console.error('Errore durante il caricamento dei prodotti:', err)
        setError(getApiErrorMessage(err, 'Impossibile caricare i prodotti.'))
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

  return { products, loading, error, refetch }
}
