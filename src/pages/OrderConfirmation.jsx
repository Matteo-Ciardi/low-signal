import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'

import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import { getApiErrorMessage, getPaymentStatus } from '@/services/checkout'

const MAX_POLL_ATTEMPTS = 8
const POLL_INTERVAL = 1500

/**
 * Pagina di conferma ordine. Il webhook Stripe arriva con qualche ritardo:
 * qui si interroga GET /payments/status finché l'ordine non è PAID (o finché
 * si capisce che il pagamento non è andato a buon fine).
 */
export default function OrderConfirmation() {
  const [searchParams] = useSearchParams()
  const orderId = searchParams.get('orderId')

  const { user } = useAuth()
  const { clearCart } = useCart()

  const [status, setStatus] = useState(null) // 'paid' | 'pending' | 'failed'
  const [orderNumber, setOrderNumber] = useState(null)
  const [error, setError] = useState(null)
  const clearedRef = useRef(false)

  useEffect(() => {
    if (!orderId) return undefined

    let cancelled = false
    let attempts = 0
    let timer = null

    const check = async () => {
      try {
        const result = await getPaymentStatus(orderId)
        if (cancelled) return

        attempts += 1
        setOrderNumber(result.orderNumber || null)

        if (result.paymentStatus === 'PAID') {
          setStatus('paid')
          if (!clearedRef.current) {
            clearedRef.current = true
            clearCart()
          }
          return
        }

        if (result.paymentStatus === 'FAILED' || result.paymentStatus === 'CANCELED') {
          setStatus('failed')
          return
        }

        if (attempts < MAX_POLL_ATTEMPTS) {
          timer = setTimeout(check, POLL_INTERVAL)
        } else {
          setStatus('pending')
        }
      } catch (requestError) {
        if (cancelled) return

        attempts += 1
        if (attempts < MAX_POLL_ATTEMPTS) {
          timer = setTimeout(check, POLL_INTERVAL)
        } else {
          setError(getApiErrorMessage(requestError, 'Impossibile verificare lo stato del pagamento.'))
        }
      }
    }

    check()

    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [orderId, clearCart])

  if (!orderId) {
    return (
      <Shell>
        <p className="font-mono text-[11px] text-muted-foreground">
          Riferimento d'ordine mancante.
        </p>
        <Buttons />
      </Shell>
    )
  }

  if (error) {
    return (
      <Shell>
        <p className="max-w-md font-mono text-[11px] leading-relaxed text-red-500">{error}</p>
        <Buttons />
      </Shell>
    )
  }

  if (!status) {
    return (
      <Shell>
        <p className="font-mono text-[10px] tracking-[1.5px] uppercase text-muted-foreground animate-pulse">
          VERIFYING PAYMENT…
        </p>
      </Shell>
    )
  }

  if (status === 'failed') {
    return (
      <Shell>
        <p className="text-primary font-mono text-[9px] font-bold tracking-[3.15px] uppercase">
          PAYMENT NOT COMPLETED
        </p>
        <h1 className="mt-4 font-display text-[clamp(2.75rem,4.7vw,4.5rem)] leading-[0.9] tracking-tight">
          PAYMENT <span className="text-primary">FAILED.</span>
        </h1>
        <p className="mt-6 max-w-md font-body text-sm text-muted-foreground">
          Il pagamento non è andato a buon fine. Controlla i dati della carta e riprova, il
          carrello è ancora dove l'hai lasciato.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link to="/checkout" className="btn-primary h-12">
            RETRY PAYMENT
            <ArrowRight size={14} strokeWidth={1.5} className="ml-3" aria-hidden="true" />
          </Link>
          <Link to="/collections" className="btn-secondary h-12">
            ALL COLLECTIONS
          </Link>
        </div>
      </Shell>
    )
  }

  if (status === 'pending') {
    return (
      <Shell>
        <p className="text-primary font-mono text-[9px] font-bold tracking-[3.15px] uppercase">
          PAYMENT PROCESSING
        </p>
        <h1 className="mt-4 font-display text-[clamp(2.75rem,4.7vw,4.5rem)] leading-[0.9] tracking-tight">
          ALMOST <span className="text-primary">THERE.</span>
        </h1>
        <p className="mt-6 max-w-md font-body text-sm text-muted-foreground">
          Stiamo ancora verificando il pagamento con la banca. Ricarica tra qualche istante o
          controlla lo storico ordini dal tuo profilo.
        </p>
        <Buttons />
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="bg-primary flex h-16 w-16 items-center justify-center">
        <Check size={28} strokeWidth={2} className="text-background" aria-hidden="true" />
      </div>

      <p className="text-primary mt-8 font-mono text-[9px] font-bold tracking-[3.15px] uppercase">
        ORDER CONFIRMED
      </p>

      <h1 className="mt-4 font-display text-[clamp(2.75rem,4.7vw,4.5rem)] leading-[0.9] tracking-tight">
        YOU'RE
        <br />
        <span className="text-primary">LOCKED IN.</span>
      </h1>

      <div className="border-border bg-black-800 mt-8 border px-10 py-6 text-center">
        <p className="font-mono text-[9px] tracking-[2.7px] uppercase text-muted-foreground">
          ORDER NUMBER
        </p>
        <p className="text-foreground mt-2 font-mono text-2xl font-bold">
          {orderNumber || `#${orderId}`}
        </p>
      </div>

      <div className="mt-8 flex flex-col gap-1 font-body text-sm text-muted-foreground">
        <p>
          Confirmation sent to{' '}
          <span className="font-medium text-foreground">{user?.email || 'your account'}</span>.
        </p>
        <p>STANDARD delivery · 5-8 business days</p>
      </div>

      <Buttons />
    </Shell>
  )
}

function Shell({ children }) {
  return (
    <div className="bg-background min-h-screen pt-14">
      <div className="border-border flex min-h-[70vh] flex-col items-center justify-center border-b px-4 py-20 text-center">
        {children}
      </div>
    </div>
  )
}

function Buttons() {
  return (
    <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
      <Link to="/" className="btn-primary h-12">
        KEEP SHOPPING
        <ArrowRight size={14} strokeWidth={1.5} className="ml-3" aria-hidden="true" />
      </Link>
      <Link to="/collections" className="btn-secondary h-12">
        ALL COLLECTIONS
      </Link>
    </div>
  )
}
