import { useEffect } from 'react'
import { useAlert } from '@/context/AlertContext'

const MESSAGE =
  'Si è verificato un errore imprevisto. Riprova; se continua, ricarica la pagina.'

/**
 * Rete di sicurezza a livello di window: qualsiasi promessa non gestita o
 * eccezione non catturata da un ErrorBoundary finisce in un toast visibile
 * all'utente invece di restare solo nella console.
 * Va montato dentro AlertProvider.
 */
export default function GlobalErrorHandler() {
  const { showAlert } = useAlert()

  useEffect(() => {
    let lastShownAt = 0

    const notify = (error) => {
      // Un toast alla volta: un bug che scatena molti errori non deve
      // martellare l'utente con notifiche identiche.
      const now = Date.now()
      if (now - lastShownAt < 3000) return
      lastShownAt = now
      console.error('Errore globale non gestito:', error)
      showAlert(MESSAGE)
    }

    const onUnhandledRejection = (event) => {
      event.preventDefault()
      notify(event.reason)
    }

    const onError = (event) => {
      // Gli errori di risorse (immagine/script 404) non sono errori JS.
      if (event.error) notify(event.error)
    }

    window.addEventListener('unhandledrejection', onUnhandledRejection)
    window.addEventListener('error', onError)
    return () => {
      window.removeEventListener('unhandledrejection', onUnhandledRejection)
      window.removeEventListener('error', onError)
    }
  }, [showAlert])

  return null
}
