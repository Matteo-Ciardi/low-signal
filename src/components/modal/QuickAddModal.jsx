import { useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

import { useModal } from '@/hooks/useModal'
import { useCart } from '@/context/CartContext'
import QuickAddContent from './QuickAddContent'

/** Stato della viewport osservato senza effetti di sincronizzazione. */
function subscribeViewport(callback) {
  const mediaQuery = window.matchMedia('(min-width: 1024px)')
  mediaQuery.addEventListener('change', callback)
  return () => mediaQuery.removeEventListener('change', callback)
}

const getViewportSnapshot = () => window.matchMedia('(min-width: 1024px)').matches
const getServerSnapshot = () => false

export default function QuickAddModal({ isOpen, product, onClose }) {
  const isDesktop = useSyncExternalStore(subscribeViewport, getViewportSnapshot, getServerSnapshot)

  /**
   * La scelta dell'utente è legata al prodotto per cui è stata fatta:
   * se la modale viene riaperta su un altro articolo, la selezione vecchia
   * viene ignorata (prima serviva un effetto di reset che il lint segnalava).
   */
  const [selection, setSelection] = useState(null)
  const [dragY, setDragY] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  const { addItem, openCart } = useCart()

  const startYRef = useRef(0)

  const handleSelectSize = (size) => {
    setSelection({ productId: product?.id ?? null, size })
  }

  // Auto-selezione mobile: solo una taglia REALMENTE disponibile, altrimenti
  // l'utente potrebbe aggiungere al carrello un articolo in esaurimento.
  const autoSize =
    !isDesktop && product
      ? (product.variants?.find((variant) => (variant.stockQuantity ?? 0) > 0)?.size ?? null)
      : null

  const selectedSize =
    selection && selection.productId === product?.id ? selection.size : autoSize

  // Aggiunge il prodotto al carrello, chiude la modale e apre la sidebar
  const handleAddToCart = ({ product: item, size }) => {
    addItem(item, size)
    onClose()
    openCart()
  }

  // Scroll lock + Escape key
  useModal(isOpen, onClose)

  // Drag-to-dismiss handlers (sheet only)
  const handleTouchStart = (e) => {
    startYRef.current = e.touches[0].clientY
    setIsDragging(true)
  }

  const handleTouchMove = (e) => {
    if (!isDragging) return

    const currentY = e.touches[0].clientY
    const deltaY = currentY - startYRef.current

    if (deltaY <= 0) {
      setDragY(0)
      return
    }

    setDragY(deltaY)
  }

  const handleTouchEnd = () => {
    setIsDragging(false)

    if (dragY > 200) {
      onClose()
      setDragY(0)
      return
    }

    setDragY(0)
  }

  if (!isOpen || !product) return null

  // Desktop: centered overlay
  if (isDesktop) {
    return createPortal(
      <div className="fixed inset-0 z-1200 flex items-center justify-center">
        <button
          type="button"
          aria-label="Chiudi anteprima rapida"
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-add-title"
          className="bg-card border-border relative z-10 w-full max-w-2xl rounded-2xl border p-8 shadow-2xl"
        >
          <QuickAddContent
            product={product}
            selectedSize={selectedSize}
            setSelectedSize={handleSelectSize}
            onClose={onClose}
            onAddToCart={handleAddToCart}
          />
        </div>
      </div>,
      document.body
    )
  }

  // Mobile: bottom sheet with drag-to-dismiss
  return createPortal(
    <div className="fixed inset-0 z-1200">
      <button
        type="button"
        aria-label="Chiudi anteprima rapida"
        className="absolute inset-0 bg-black/60 backdrop-blur"
        onClick={onClose}
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-title"
        className="surface-card absolute right-0 bottom-0 left-0 rounded-t-3xl border-b-0 px-5 pt-4 pb-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        style={{
          transform: `translateY(${dragY}px)`,
          transition: isDragging ? 'none' : 'transform 220ms ease',
        }}
      >
        <div
          className="mb-5 flex touch-none items-center justify-center py-2"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="h-1.5 w-14 rounded-full bg-white/20" />
        </div>

        <QuickAddContent
          product={product}
          selectedSize={selectedSize}
          setSelectedSize={handleSelectSize}
          onClose={onClose}
          onAddToCart={handleAddToCart}
          headerProps={{
            className: 'mb-5 flex touch-none items-start justify-between gap-4',
            onTouchStart: handleTouchStart,
            onTouchMove: handleTouchMove,
            onTouchEnd: handleTouchEnd,
          }}
        />
      </section>
    </div>,
    document.body
  )
}
