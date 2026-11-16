import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { useCart } from '@/context/CartContext'
import useCheckout from '@/hooks/useCheckout'
import {
  buildOrderItems,
  buildStripeBillingDetails,
  clearStoredOrderCtx,
  createOrder,
  createPaymentIntent,
  getApiErrorMessage,
  readStoredOrderCtx,
  storeOrderCtx,
  subscribeNewsletter,
} from '@/services/checkout'

import CheckoutHero from '@/components/checkout/CheckoutHero'
import CheckoutStepper from '@/components/checkout/CheckoutStepper'
import ContactStep from '@/components/checkout/ContactStep'
import OrderSummary from '@/components/checkout/OrderSummary'
import PaymentStep from '@/components/checkout/PaymentStep'
import ShippingStep from '@/components/checkout/ShippingStep'
import { stripeConfigured } from '@/services/stripe'

/** Indirizzo di spedizione == fatturazione: il design non prevede un form separato. */
function buildAddress(shipping) {
  return {
    fullName: `${shipping.firstName} ${shipping.lastName}`.trim(),
    street: [shipping.street, shipping.apt].filter(Boolean).join(', '),
    city: shipping.city,
    postalCode: shipping.postalCode,
    province: shipping.province,
    country: shipping.country,
  }
}

export default function Checkout() {
  const { items, total } = useCart()
  const navigate = useNavigate()
  const { step, contact, shipping, goToStep, updateContact, updateShipping } = useCheckout()

  // Cambiando indirizzo o quantità l'ordine già creato non è più valido:
  // la firma identifica quale variante del checkout è stata preparata.
  const signature = useMemo(
    () =>
      JSON.stringify([
        buildAddress(shipping),
        items.map((item) => [item.key, item.quantity]),
      ]),
    [shipping, items]
  )

  // Al refresh dello step PAYMENT l'ordine esistente viene ripristinato dallo
  // storage invece di essere ricreato (vedi readStoredOrderCtx).
  const [orderCtx, setOrderCtx] = useState(() => readStoredOrderCtx(signature))
  const [maxStep, setMaxStep] = useState(step)
  const [preparing, setPreparing] = useState(false)
  const [prepareError, setPrepareError] = useState(null)
  const [paying, setPaying] = useState(false)

  const inFlightRef = useRef(false)
  const failedSignatureRef = useRef(null)

  const preparePayment = useCallback(
    async (currentSignature) => {
      // Guardia contro doppio click su RETRY o effetto che scatta due volte:
      // due esecuzioni parallele creerebbero due ordini.
      if (inFlightRef.current) return
      inFlightRef.current = true
      setPreparing(true)
      setPrepareError(null)

      try {
        // 1) Se per questa firma esiste già un ordine, lo si riusa: serve
        //    solo a procurarsi il PaymentIntent.
        const stored = readStoredOrderCtx(currentSignature)
        let orderId = stored?.orderId ?? null
        let orderNumber = stored?.orderNumber ?? null

        if (!orderId) {
          const orderItems = await buildOrderItems(items)
          const address = buildAddress(shipping)
          const order = await createOrder({
            items: orderItems,
            shippingAddress: address,
            billingAddress: address,
            // Dati del passo CONTACT: il telefono di consegna e l'email di
            // contatto devono finire sull'ordine, non restare solo su Stripe.
            email: contact.email,
            phone: contact.phone,
          })
          orderId = order.id
          orderNumber = order.orderNumber
          // Salvataggio intermedio: se l'intent fallisce, il retry non
          // ricrea l'ordine ma riprende da qui.
          storeOrderCtx({ signature: currentSignature, orderId, orderNumber })
        }

        const intent = await createPaymentIntent(orderId)

        const ctx = {
          signature: currentSignature,
          orderId,
          orderNumber,
          clientSecret: intent.clientSecret,
          amountCents: intent.amountCents,
          currency: intent.currency,
        }
        setOrderCtx(ctx)
        storeOrderCtx(ctx)
      } catch (error) {
        failedSignatureRef.current = currentSignature
        setPrepareError(
          getApiErrorMessage(error, 'Impossibile preparare il pagamento. Riprova.')
        )
      } finally {
        inFlightRef.current = false
        setPreparing(false)
      }
    },
    [items, shipping, contact.email, contact.phone]
  )

  // L'ordine viene creato solo entrando nello step di pagamento: così lo stock
  // non viene bloccato finché l'utente sta ancora compilando gli indirizzi.
  useEffect(() => {
    if (step !== 3 || !stripeConfigured || inFlightRef.current) return
    if (orderCtx?.signature === signature) return
    if (failedSignatureRef.current === signature) return

    preparePayment(signature)
  }, [step, signature, orderCtx, preparePayment])

  const handleContactContinue = (data) => {
    updateContact(data)
    if (data.newsletter) subscribeNewsletter(data.email)
    setMaxStep((current) => Math.max(current, 2))
    goToStep(2)
  }

  const handleShippingContinue = (data) => {
    updateShipping(data)
    failedSignatureRef.current = null
    setMaxStep((current) => Math.max(current, 3))
    goToStep(3)
  }

  const handleRetryPrepare = () => {
    if (inFlightRef.current) return
    failedSignatureRef.current = null
    preparePayment(signature)
  }

  const handlePaid = () => {
    if (!orderCtx) return
    navigate(`/checkout/confirmation?orderId=${orderCtx.orderId}`, { replace: true })
  }

  const cartEmpty = items.length === 0

  // Carrello vuoto: c'è niente da pagare, e l'ordine preparato non ha più
  // senso (la firma non corrisponderà più a nessun carrello).
  useEffect(() => {
    if (cartEmpty) clearStoredOrderCtx()
  }, [cartEmpty])

  if (cartEmpty) {
    return <Navigate to="/collections" replace />
  }

  return (
    <div className="bg-background min-h-screen pt-14">
      <div className="px-4 sm:px-6 lg:px-10">
        <CheckoutHero />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px]">
        <div className="border-border px-4 py-12 sm:px-6 lg:border-r lg:px-10">
          <div className="max-w-[1033px]">
            <CheckoutStepper
              step={step}
              maxStep={maxStep}
              // Durante la preparazione del pagamento e la conferma non si
              // deve cambiare passo: si lascerebbe un ordine/orfano a metà.
              locked={step === 3 && (preparing || paying)}
              onStepChange={(next) => goToStep(next)}
            />

            <div className="mt-10">
              {step === 1 ? (
                <ContactStep
                  contact={contact}
                  onContinue={handleContactContinue}
                  onBack={() => navigate('/collections')}
                />
              ) : null}

              {step === 2 ? (
                <ShippingStep
                  shipping={shipping}
                  onContinue={handleShippingContinue}
                  onBack={() => goToStep(1)}
                />
              ) : null}

              {step === 3 ? (
                <PaymentStep
                  orderCtx={orderCtx}
                  preparing={preparing}
                  prepareError={prepareError}
                  onRetry={handleRetryPrepare}
                  holder={`${shipping.firstName} ${shipping.lastName}`.trim()}
                  billingDetails={buildStripeBillingDetails({ contact, shipping })}
                  total={total}
                  onPayingChange={setPaying}
                  onBack={() => goToStep(2)}
                  onPaid={handlePaid}
                />
              ) : null}
            </div>
          </div>
        </div>

        <aside className="border-border bg-black-800 border-t lg:border-t-0">
          {/* L'importo addebitato è quello del PaymentIntent creato dal
              backend: finché non esiste, si mostra il totale del carrello. */}
          <OrderSummary editable={step !== 3} payableCents={orderCtx?.amountCents ?? null} />
        </aside>
      </div>
    </div>
  )
}
