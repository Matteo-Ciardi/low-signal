import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

const STORAGE_KEY = 'low-signal-cart'
/** Versione dello schema salvato: quando cambia, i vecchi dati vengono scartati. */
const STORAGE_VERSION = 1

const CartContext = createContext(null)

function isValidItem(item) {
  if (!item || typeof item !== 'object') return false
  if (typeof item.key !== 'string' || !item.key) return false
  if (typeof item.slug !== 'string' || !item.slug) return false
  if (typeof item.size !== 'string' || !item.size) return false
  if (!Number.isFinite(item.price) || item.price < 0) return false
  if (!Number.isInteger(item.quantity) || item.quantity < 1) return false
  return true
}

function readStoredCart() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []

    const parsed = JSON.parse(raw)
    // Forma nuova: { version, items }. Forma vecchia: array. Un file
    // corrotto o di uno schema precedente viene buttato via invece di
    // produrre totali "€ NaN" o righe senza slug.
    const list = Array.isArray(parsed) ? parsed : parsed?.items
    if (!Array.isArray(list)) return []
    if (!Array.isArray(parsed) && parsed?.version !== STORAGE_VERSION) return []

    return list.filter(isValidItem)
  } catch {
    return []
  }
}

function getPrimaryImage(product) {
  if (!product?.images || product.images.length === 0) return ''
  const primary =
    product.images.find((img) => img.isPrimary) || product.images[0]
  return primary?.imageUrl || ''
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() =>
    typeof window === 'undefined' ? [] : readStoredCart()
  )
  const [isOpen, setIsOpen] = useState(false)

  // Persistenza del carrello su localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: STORAGE_VERSION, items })
      )
    } catch {
      // Storage pieno o non disponibile: il carrello resta in memoria
    }
  }, [items])

  const openCart = useCallback(() => setIsOpen(true), [])
  const closeCart = useCallback(() => setIsOpen(false), [])

  const addItem = useCallback((product, size) => {
    if (!product) return

    const key = `${product.id}-${size}`
    const variant = (product.variants || []).find((entry) => entry.size === size)
    // Disponibilità della taglia: serve a non far superare lo stock sia qui
    // sia nel carrello (i controlli + e - vengono bloccati al massimo).
    const stockQuantity = Number.isFinite(variant?.stockQuantity)
      ? variant.stockQuantity
      : undefined

    setItems((prev) => {
      const existing = prev.find((item) => item.key === key)

      if (existing) {
        const max = Number.isFinite(existing.stockQuantity)
          ? existing.stockQuantity
          : Infinity
        return prev.map((item) =>
          item.key === key
            ? {
                ...item,
                quantity: Math.min(item.quantity + 1, max),
                stockQuantity: item.stockQuantity ?? stockQuantity,
              }
            : item
        )
      }

      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          slug: product.slug,
          size,
          price: product.price ?? 0,
          image: getPrimaryImage(product),
          quantity: 1,
          stockQuantity,
        },
      ]
    })
  }, [])

  const removeItem = useCallback((key) => {
    setItems((prev) => prev.filter((item) => item.key !== key))
  }, [])

  const setQuantity = useCallback((key, quantity) => {
    if (quantity < 1) {
      setItems((prev) => prev.filter((item) => item.key !== key))
      return
    }

    setItems((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item
        const max = Number.isFinite(item.stockQuantity) ? item.stockQuantity : Infinity
        return { ...item, quantity: Math.max(1, Math.min(Math.floor(quantity), max)) }
      })
    )
  }, [])

  const clearCart = useCallback(() => setItems([]), [])

  const count = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  )

  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  )

  const value = useMemo(
    () => ({
      items,
      isOpen,
      count,
      total,
      addItem,
      removeItem,
      setQuantity,
      clearCart,
      openCart,
      closeCart,
    }),
    [
      items,
      isOpen,
      count,
      total,
      addItem,
      removeItem,
      setQuantity,
      clearCart,
      openCart,
      closeCart,
    ]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)

  if (!context) {
    throw new Error('useCart deve essere utilizzato dentro un CartProvider')
  }

  return context
}
