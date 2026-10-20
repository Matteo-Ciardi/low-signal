import api from './api'

/**
 * Paesi supportati dallo step di spedizione.
 * `code` serve a tradurre il nome in ISO 3166-1 alpha-2: e' il formato che
 * Stripe accetta per billing_details.address.country.
 */
export const COUNTRIES = [
  { name: 'Italy', code: 'IT' },
  { name: 'France', code: 'FR' },
  { name: 'Germany', code: 'DE' },
  { name: 'Spain', code: 'ES' },
  { name: 'Portugal', code: 'PT' },
  { name: 'Netherlands', code: 'NL' },
  { name: 'Belgium', code: 'BE' },
  { name: 'Switzerland', code: 'CH' },
  { name: 'Austria', code: 'AT' },
  { name: 'United Kingdom', code: 'GB' },
  { name: 'United States', code: 'US' },
  { name: 'Canada', code: 'CA' },
  { name: 'Japan', code: 'JP' },
  { name: 'Australia', code: 'AU' },
]

/**
 * Il Payment Element e' configurato con billingDetails = "never": email,
 * telefono e indirizzo non si raccogliono la' perche' si chiedono gia' negli
 * step CONTACT e SHIPPING. Stripe pero' esige quei dati in
 * confirmParams.payment_method_data.billing_details al momento della conferma,
 * altrimenti rifiuta il pagamento con un IntegrationError: li ricaviamo qui
 * dallo stato del checkout.
 *
 * Il nome non compare perche' lo raccoglie l'Element stesso (name: "always").
 */
export function buildStripeBillingDetails({ contact, shipping }) {
  const country = COUNTRIES.find((entry) => entry.name === shipping?.country)

  return {
    ...(contact?.email ? { email: contact.email } : {}),
    ...(contact?.phone ? { phone: contact.phone } : {}),
    ...(shipping?.street || shipping?.city || country
      ? {
          address: {
            ...(shipping?.street ? { line1: shipping.street } : {}),
            ...(shipping?.apt ? { line2: shipping.apt } : {}),
            ...(shipping?.city ? { city: shipping.city } : {}),
            ...(shipping?.province ? { state: shipping.province } : {}),
            ...(shipping?.postalCode ? { postal_code: shipping.postalCode } : {}),
            ...(country ? { country: country.code } : {}),
          },
        }
      : {}),
  }
}

/**
 * Legge il messaggio d'errore prodotto dal backend
 * (GlobalExceptionHandler risponde sempre con { "error": "..." }).
 */
export function getApiErrorMessage(error, fallback = 'Si è verificato un errore.') {
  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  )
}

/** Formatta un importo in EUR come "€ 296,00". */
export function formatEur(amount) {
  const value = Number(amount) || 0
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)
}

/**
 * Il carrello salva slug + size (non il variant id, che serve a POST /orders):
 * qui risolviamo ogni riga scaricando il prodotto e cercando la variante
 * corrispondente, verificando anche la disponibilità.
 */
export async function buildOrderItems(cartItems) {
  const slugs = [...new Set(cartItems.map((item) => item.slug))]
  const products = await Promise.all(slugs.map((slug) => fetchProduct(slug)))
  const bySlug = new Map(products.map((product) => [product.slug, product]))

  return cartItems.map((item) => {
    const product = bySlug.get(item.slug)

    if (!product) {
      throw new Error(`Prodotto non più disponibile: ${item.name}`)
    }

    const variant = (product.variants || []).find((v) => v.size === item.size)

    if (!variant) {
      throw new Error(`Taglia ${item.size} non disponibile per ${item.name}`)
    }

    if ((variant.stockQuantity ?? 0) < item.quantity) {
      throw new Error(
        `Stock insufficiente per ${item.name} (taglia ${item.size}): disponibili ${variant.stockQuantity ?? 0} pezzi.`
      )
    }

    return {
      productId: product.id,
      productVariantId: variant.id,
      quantity: item.quantity,
    }
  })
}

export async function fetchProduct(slug) {
  const { data } = await api.get(`/products/${encodeURIComponent(slug)}`)
  return data
}

export async function createOrder(payload) {
  const { data } = await api.post('/orders', payload)
  return data
}

export async function createPaymentIntent(orderId) {
  const { data } = await api.post('/payments/intent', { orderId })
  return data
}

export async function getPaymentStatus(orderId) {
  const { data } = await api.get(`/payments/status/${orderId}`)
  return data
}

/** Iscrizione alla newsletter: best effort, non deve bloccare il checkout. */
export async function subscribeNewsletter(email) {
  if (!email) return
  try {
    await api.post('/newsletter', { email })
  } catch (error) {
    console.warn('Iscrizione newsletter non riuscita:', getApiErrorMessage(error))
  }
}
