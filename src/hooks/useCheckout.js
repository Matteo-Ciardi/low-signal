import { useCallback, useEffect, useState } from 'react'

import { useAuth } from '@/context/AuthContext'

const STORAGE_KEY = 'low-signal-checkout'

const EMPTY_STATE = {
  step: 1,
  contact: { email: '', phone: '', newsletter: true },
  shipping: {
    firstName: '',
    lastName: '',
    street: '',
    apt: '',
    city: '',
    province: '',
    postalCode: '',
    country: 'Italy',
  },
}

function readStoredState() {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null

    return {
      step: [1, 2, 3].includes(parsed.step) ? parsed.step : 1,
      contact: { ...EMPTY_STATE.contact, ...(parsed.contact || {}) },
      shipping: { ...EMPTY_STATE.shipping, ...(parsed.shipping || {}) },
    }
  } catch {
    return null
  }
}

/**
 * Stato dei 3 passi del checkout, persistito in sessionStorage così che un
 * refresh o un ritorno dal pagamento non azzera ciò che l'utente ha compilato.
 */
export default function useCheckout() {
  const { user } = useAuth()
  const [state, setState] = useState(() => {
    const base = readStoredState() || EMPTY_STATE
    if (!user) return base

    // I dati dell'account servono da default, ma non sovrascrivono
    // ciò che l'utente ha già compilato in uno step precedente.
    return {
      ...base,
      contact: {
        ...base.contact,
        email: base.contact.email || user.email || '',
      },
      shipping: {
        ...base.shipping,
        firstName: base.shipping.firstName || user.name || '',
        lastName: base.shipping.lastName || user.surname || '',
      },
    }
  })

  useEffect(() => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage non disponibile: lo stato resta solo in memoria
    }
  }, [state])

  const goToStep = useCallback((step) => {
    setState((prev) => ({ ...prev, step }))
  }, [])

  const updateContact = useCallback((patch) => {
    setState((prev) => ({ ...prev, contact: { ...prev.contact, ...patch } }))
  }, [])

  const updateShipping = useCallback((patch) => {
    setState((prev) => ({ ...prev, shipping: { ...prev.shipping, ...patch } }))
  }, [])

  const reset = useCallback(() => {
    setState(EMPTY_STATE)
    try {
      window.sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }, [])

  return {
    step: state.step,
    contact: state.contact,
    shipping: state.shipping,
    goToStep,
    updateContact,
    updateShipping,
    reset,
  }
}
