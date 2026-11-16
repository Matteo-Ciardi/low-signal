import { useEffect } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

function isVisible(element) {
  // getClientRects funziona anche per gli elementi position: fixed,
  // per cui offsetParent è null.
  return element.getClientRects().length > 0
}

/** Dialogo aperto in cima alla pila (gli ultimi aperti sono in coda al body). */
function getTopDialog() {
  const dialogs = document.querySelectorAll('[role="dialog"]')
  return dialogs[dialogs.length - 1] ?? null
}

/**
 * Comportamento comune a tutte le modali: scroll lock, Escape e focus trap.
 *
 * Il focus trap è ciò che rende usabile il contenuto senza mouse: Tab resta
 * dentro la modale (avvolgendo all'inizio/fine) e, quando si chiude, il
 * focus torna all'elemento che l'aveva aperta invece di sparire in body.
 */
export function useModal(isOpen, onClose) {
  useEffect(() => {
    if (!isOpen) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const dialog = getTopDialog()
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    const getFocusable = () =>
      dialog ? [...dialog.querySelectorAll(FOCUSABLE_SELECTOR)].filter(isVisible) : []

    if (dialog) {
      const items = getFocusable()
      if (items.length > 0) {
        items[0].focus()
      } else {
        dialog.setAttribute('tabindex', '-1')
        dialog.focus()
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key !== 'Tab' || !dialog) return

      const items = getFocusable()
      if (items.length === 0) {
        event.preventDefault()
        return
      }

      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement

      if (!dialog.contains(active)) {
        event.preventDefault()
        first.focus()
        return
      }

      if (event.shiftKey && active === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus()
      }
    }
  }, [isOpen, onClose])
}
