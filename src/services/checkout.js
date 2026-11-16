import api from './api'
import { expectObject, getApiErrorMessage, userError } from './errors'

export { getApiErrorMessage }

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
 * `getApiErrorMessage` (usato qui sotto in subscribeNewsletter e nei
 * componenti checkout) vive in services/errors.js: unica implementazione
 * per tutto il progetto, esportata anche da questo modulo per comodita'.
 */

/**
 * Formatta un importo in EUR come "€ 296,00".
 * Unica formattazione per carrello, riepilogo e bottone di pagamento:
 * prima il carrello usava `toFixed(2)` ("€ 1540.00") e il checkout
 * l'italiano con zero decimali ("€ 1540"), mostrando totali diversi.
 */
export function formatEur(amount) {
  const value = Number(amount) || 0
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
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
      // userError: il testo va mostrato così com'è (senza, il checkout lo
      // avrebbe rimpiazzato con "Impossibile contattare il server").
      throw userError(`Prodotto non più disponibile: ${item.name}`)
    }

    const variant = (product.variants || []).find((v) => v.size === item.size)

    if (!variant) {
      throw userError(`Taglia ${item.size} non disponibile per ${item.name}`)
    }

    if ((variant.stockQuantity ?? 0) < item.quantity) {
      throw userError(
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
  return expectObject(data, 'Prodotto non valido dal server.')
}

export async function createOrder(payload) {
  const { data } = await api.post('/orders', payload)
  return expectObject(data, 'Ordine non confermato dal server. Riprova.')
}

export async function createPaymentIntent(orderId) {
  const { data } = await api.post('/payments/intent', { orderId })
  return expectObject(data, 'Pagamento non preparato dal server. Riprova.')
}

export async function getPaymentStatus(orderId) {
  const { data } = await api.get(`/payments/status/${orderId}`)
  return expectObject(data, 'Stato del pagamento non disponibile. Riprova.')
}

/**
 * Contesto dell'ordine creato durante lo step PAYMENT.
 *
 * Motivo: `step` e i dati di spedizione sono persistiti, mentre prima
 * l'ordine e il clientSecret vivevano solo nello stato del componente: un
 * refresh (o un retry) creava un SECONDO ordine + PaymentIntent. Salvandolo
 * in sessionStorage e verificando la firma (indirizzo + articoli), il
 * refresh riusa lo stesso ordine invece di duplicarlo.
 */
const ORDER_CTX_KEY = 'low-signal-order-ctx'

export function readStoredOrderCtx(signature) {
  try {
    const raw = window.sessionStorage.getItem(ORDER_CTX_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    if (parsed.signature !== signature) return null
    if (!parsed.orderId) return null
    return parsed
  } catch {
    return null
  }
}

export function storeOrderCtx(ctx) {
  try {
    window.sessionStorage.setItem(ORDER_CTX_KEY, JSON.stringify(ctx))
  } catch {
    // Storage non disponibile: si ricade nel comportamento precedente
  }
}

export function clearStoredOrderCtx() {
  try {
    window.sessionStorage.removeItem(ORDER_CTX_KEY)
  } catch {
    // ignore
  }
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
