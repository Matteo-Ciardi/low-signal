import { useState, useEffect, useCallback } from 'react'
import api from '@/services/api'
import { expectArray, getApiErrorMessage } from '@/services/errors'

/**
 * Ordini dell'utente autenticato (GET /orders/my).
 *
 * Stesso pattern di useCollections: effetto con flag `cancelled`, nessun
 * setState sincrono dentro l'effetto. L'endpoint è protetto ma il token
 * Bearer viene già allegato da services/api.js, quindi qui non serve
 * nessuna configurazione particolare.
 *
 * Il backend restituisce la lista già ordinata per createdAt DESC
 * (ORDER BY o.createdAt DESC): nessun ordinamento lato client.
 */
export function useMyOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      try {
        const response = await api.get('/orders/my')
        if (cancelled) return
        setOrders(expectArray(response.data))
        setError(null)
      } catch (err) {
        if (cancelled) return
        console.error('Errore durante il caricamento degli ordini:', err)
        setError(getApiErrorMessage(err, 'Impossibile caricare gli ordini.'))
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

  return { orders, loading, error, refetch }
}
