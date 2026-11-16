import { useState, useEffect, useCallback } from 'react'
import api from '@/services/api'
import { expectObject, getApiErrorMessage } from '@/services/errors'

/**
 * Singolo prodotto per slug. Stesso pattern degli altri hook: fetch
 * nell'effetto con flag `cancelled`, nessun setState sincrono dentro
 * l'effetto, `refetch` per riprovare da un handler utente.
 */
export function useProduct(slug) {
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!slug) return undefined
    let cancelled = false

    ;(async () => {
      try {
        const response = await api.get(`/products/${slug}`)
        if (cancelled) return
        setProduct(expectObject(response.data, 'Prodotto non valido dal server.'))
        setError(null)
      } catch (err) {
        if (cancelled) return
        console.error('Errore durante il caricamento del prodotto:', err)
        setError(getApiErrorMessage(err, 'Impossibile caricare il prodotto.'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [slug, reload])

  const refetch = useCallback(() => {
    setLoading(true)
    setError(null)
    setReload((value) => value + 1)
  }, [])

  return { product, loading, error, refetch }
}
