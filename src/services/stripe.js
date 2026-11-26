import { loadStripe } from '@stripe/stripe-js/pure'

export const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY

/** Usato dalla pagina di checkout per non creare ordini se Stripe non è configurato. */
export const stripeConfigured = Boolean(publishableKey)

let stripePromise = null

/**
 * Stripe.js viene caricato solo quando si arriva davvero al pagamento:
 * il path "pure" evita che il bundle lo scarichi a ogni pagina.
 *
 * Se il caricamento fallisce (ad-blocker, proxy aziendale, offline) la
 * promise viene azzerata: così un tentativo successivo riprova davvero,
 * invece di restare piantato su una promise rifiutata per sempre.
 */
export function getStripePromise() {
  if (!stripePromise && publishableKey) {
    stripePromise = loadStripe(publishableKey, {
      developerTools: { assistant: { enabled: import.meta.env.DEV } },
    })
    stripePromise.catch(() => {
      stripePromise = null
    })
  }
  return stripePromise
}
