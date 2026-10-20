import { useState } from 'react'
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js/pure'
import { Lock } from 'lucide-react'

import { formatEur } from '@/services/checkout'
import StepActions from './StepActions'

const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY

/** Usato dalla pagina di checkout per non creare ordini se Stripe non è configurato. */
export const stripeConfigured = Boolean(publishableKey)

let stripePromise = null

/**
 * Stripe.js viene caricato solo quando si arriva davvero al pagamento:
 * il path "pure" evita che il bundle lo scarichi a ogni pagina.
 */
function getStripe() {
  if (!stripePromise && publishableKey) {
    stripePromise = loadStripe(publishableKey)
  }
  return stripePromise
}

/**
 * Tema scuro/arancione per il Payment Element: riproduce i colori e i font
 * del design (bg #242424, testo #F0EDE6, primario #E8890A, angoli vivi).
 */
const appearance = {
  variables: {
    colorPrimary: '#E8890A',
    colorBackground: '#242424',
    colorText: '#F0EDE6',
    colorTextSecondary: '#888480',
    colorDanger: '#D4183D',
    colorIcon: '#888480',
    fontFamily: 'Barlow, sans-serif',
    fontSizeBase: '14px',
    borderRadius: '0px',
    spacingUnit: '4px',
  },
  rules: {
    '.Input': {
      border: '1px solid rgba(240, 237, 230, 0.12)',
      backgroundColor: '#242424',
      color: '#F0EDE6',
      padding: '14px 16px',
      boxShadow: 'none',
    },
    '.Input:focus': {
      borderColor: '#E8890A',
      boxShadow: 'none',
    },
    '.Input::placeholder': {
      color: 'rgba(136, 132, 128, 0.5)',
    },
    '.Input--invalid': {
      borderColor: '#D4183D',
      color: '#F0EDE6',
    },
    '.Label': {
      fontFamily: 'Space Mono, monospace',
      fontSize: '9px',
      letterSpacing: '2.25px',
      textTransform: 'uppercase',
      color: '#888480',
      marginBottom: '8px',
    },
    '.ErrorText': {
      fontFamily: 'Space Mono, monospace',
      fontSize: '11px',
      color: '#D4183D',
    },
    '.Tab': {
      backgroundColor: '#242424',
      borderColor: 'rgba(240, 237, 230, 0.12)',
      color: '#888480',
      fontFamily: 'Space Mono, monospace',
      fontSize: '10px',
      letterSpacing: '1.5px',
      textTransform: 'uppercase',
    },
    '.Tab:hover': {
      color: '#F0EDE6',
    },
    '.Tab--selected': {
      borderColor: '#E8890A',
      color: '#F0EDE6',
    },
    '.TabIcon': {
      color: '#888480',
    },
    '.TabIcon--selected': {
      color: '#E8890A',
    },
  },
}

/** Card grafica decorativa ripresa dal frame "Desktop | Checkout 3". */
function CardPreview({ holder }) {
  return (
    <div className="bg-black-600 relative h-[205px] w-full max-w-[320px] overflow-hidden border border-border p-6">
      <div className="from-primary/30 pointer-events-none absolute inset-0 bg-gradient-to-br via-transparent to-primary/10" />

      <div className="relative flex items-start justify-between">
        <span className="font-display text-xs tracking-[1.8px] text-foreground">VOID SUPPLY</span>
        <span className="flex items-center">
          <span className="bg-primary h-6 w-6 rounded-full opacity-80" />
          <span className="bg-primary/60 -ml-3 h-6 w-6 rounded-full" />
        </span>
      </div>

      <p className="text-foreground relative mt-14 font-mono text-base font-bold tracking-[3.2px]">
        1111 1111 1111 1111
      </p>

      <div className="relative mt-5 flex items-end justify-between">
        <div>
          <p className="font-mono text-[8px] tracking-[1.2px] uppercase text-muted-foreground">
            CARDHOLDER
          </p>
          <p className="text-foreground mt-1 font-body text-xs font-bold tracking-[0.6px] uppercase">
            {holder || '—'}
          </p>
        </div>
        <div>
          <p className="font-mono text-[8px] tracking-[1.2px] uppercase text-muted-foreground">
            EXPIRES
          </p>
          <p className="text-foreground mt-1 font-mono text-xs font-bold">11/11</p>
        </div>
      </div>
    </div>
  )
}

function PaymentForm({ orderId, total, holder, billingDetails, onBack, onPaid }) {
  const stripe = useStripe()
  const elements = useElements()
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)

  // Nota: l'intent creato dal backend dichiara esplicitamente
  // payment_method_types = ["card"], quindi il Payment Element offre solo la
  // carta. Non si chiama elements.update({ allowedPaymentMethodTypes }) perche'
  // quell'opzione e' valida solo con Elements in modalita' mode ('payment'/
  // 'setup'): con la conferma lato server Stripe la rifiuta con un
  // IntegrationError e l'update resta "pending", rendendo poi invalide tutte le
  // confirmPayment successive.
  const handlePay = async (event) => {
    event.preventDefault()

    if (!stripe || !elements || submitting) return

    setSubmitting(true)
    setErrorMessage(null)

    try {
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/checkout/confirmation?orderId=${orderId}`,
          // Il Payment Element e' configurato con i billingDetails a "never"
          // (email, telefono e indirizzo si raccolgono gia' negli step CONTACT
          // e SHIPPING): avendo opted-out dalla raccolta, quei dati vanno
          // passati qui, altrimenti Stripe rifiuta la conferma con un
          // IntegrationError.
          ...(billingDetails
            ? { payment_method_data: { billing_details: billingDetails } }
            : {}),
        },
        redirect: 'if_required',
      })

      if (error) {
        setErrorMessage(error.message || 'Pagamento non riuscito. Riprova.')
        return
      }

      // Con "if_required" le carte senza 3DS tornano qui senza redirect:
      // la pagina di conferma interroga il backend (il webhook arriva dopo).
      onPaid()
    } catch (error) {
      // Stripe rifiuta la promise (invece di risolverla con { error }), ad
      // esempio quando un update dell'Element e' ancora pending: senza questo
      // catch il bottone resterebbe piantato su "LOADING" senza messaggi.
      console.error('Conferma del pagamento non riuscita:', error)
      setErrorMessage(error?.message || 'Pagamento non riuscito. Riprova.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handlePay} noValidate>
      <h2 className="font-display text-2xl leading-none tracking-tight uppercase text-foreground">
        PAYMENT
      </h2>

      <div className="mt-8 max-w-[512px]">
        <CardPreview holder={holder} />
      </div>

      <div className="mt-8 max-w-[512px]">
        <PaymentElement
          options={{
            layout: 'tabs',
            paymentMethodOrder: ['card'],
            defaultValues: { billingDetails: { name: holder } },
            fields: {
              billingDetails: {
                name: 'always',
                email: 'never',
                phone: 'never',
                address: 'never',
              },
            },
          }}
        />
      </div>

      {errorMessage ? (
        <p className="mt-4 max-w-[512px] font-mono text-[11px] leading-relaxed text-red-500">
          {errorMessage}
        </p>
      ) : null}

      <p className="text-muted-foreground mt-6 flex items-center gap-2 font-mono text-[9px] tracking-[1.08px]">
        <Lock size={10} strokeWidth={1.5} aria-hidden="true" />
        256-BIT SSL ENCRYPTION. YOUR DATA IS NEVER STORED.
      </p>

      <StepActions
        type="submit"
        label={`PLACE ORDER · ${formatEur(total)}`}
        loading={submitting || !stripe}
        onBack={onBack}
      />
    </form>
  )
}

/**
 * Step 03 — Payment. Mostra uno stato di preparazione finché il backend non ha
 * creato ordine e PaymentIntent, poi monta il Payment Element di Stripe.
 */
export default function PaymentStep({
  orderCtx,
  preparing,
  prepareError,
  onRetry,
  holder,
  billingDetails,
  total,
  onBack,
  onPaid,
}) {
  if (!publishableKey) {
    return (
      <div className="max-w-[512px]">
        <h2 className="font-display text-2xl leading-none tracking-tight uppercase text-foreground">
          PAYMENT
        </h2>
        <p className="border-border mt-8 border p-4 font-mono text-[11px] leading-relaxed text-muted-foreground">
          Configurazione mancante: imposta VITE_STRIPE_PUBLISHABLE_KEY (chiave pk_test_) nel file
          .env per abilitare i pagamenti.
        </p>
        <div className="mt-10">
          <button
            type="button"
            onClick={onBack}
            className="font-mono text-[10px] tracking-[1.5px] text-muted-foreground transition-colors hover:text-foreground"
          >
            ← BACK
          </button>
        </div>
      </div>
    )
  }

  if (preparing) {
    return (
      <div className="max-w-[512px]">
        <h2 className="font-display text-2xl leading-none tracking-tight uppercase text-foreground">
          PAYMENT
        </h2>
        <p className="text-muted-foreground mt-8 font-mono text-[10px] tracking-[1.5px] uppercase">
          PREPARING SECURE PAYMENT…
        </p>
        <div className="bg-border mt-4 h-px w-full animate-pulse" />
      </div>
    )
  }

  if (prepareError || !orderCtx?.clientSecret) {
    return (
      <div className="max-w-[512px]">
        <h2 className="font-display text-2xl leading-none tracking-tight uppercase text-foreground">
          PAYMENT
        </h2>
        <p className="mt-8 font-mono text-[11px] leading-relaxed text-red-500">
          {prepareError || 'Impossibile preparare il pagamento.'}
        </p>
        <StepActions type="button" label="RETRY" onClick={onRetry} onBack={onBack} />
      </div>
    )
  }

  return (
    <Elements stripe={getStripe()} options={{ clientSecret: orderCtx.clientSecret, appearance }}>
      <PaymentForm
        orderId={orderCtx.orderId}
        total={total}
        holder={holder}
        billingDetails={billingDetails}
        onBack={onBack}
        onPaid={onPaid}
      />
    </Elements>
  )
}
