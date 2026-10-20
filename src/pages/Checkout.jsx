import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'

import { useCart } from '@/context/CartContext'
import useCheckout from '@/hooks/useCheckout'
import {
  buildOrderItems,
  buildStripeBillingDetails,
  createOrder,
  createPaymentIntent,
  getApiErrorMessage,
  subscribeNewsletter,
} from '@/services/checkout'

import CheckoutHero from '@/components/checkout/CheckoutHero'
import CheckoutStepper from '@/components/checkout/CheckoutStepper'
import ContactStep from '@/components/checkout/ContactStep'
import OrderSummary from '@/components/checkout/OrderSummary'
import PaymentStep, { stripeConfigured } from '@/components/checkout/PaymentStep'
import ShippingStep from '@/components/checkout/ShippingStep'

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

  const [maxStep, setMaxStep] = useState(step)
  const [orderCtx, setOrderCtx] = useState(null)
  const [preparing, setPreparing] = useState(false)
  const [prepareError, setPrepareError] = useState(null)

  const inFlightRef = useRef(false)
  const failedSignatureRef = useRef(null)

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

  const preparePayment = useCallback(
    async (currentSignature) => {
      inFlightRef.current = true
      setPreparing(true)
      setPrepareError(null)

      try {
        const orderItems = await buildOrderItems(items)
        const address = buildAddress(shipping)
        const order = await createOrder({
          items: orderItems,
          shippingAddress: address,
          billingAddress: address,
        })
        const intent = await createPaymentIntent(order.id)

        setOrderCtx({
          signature: currentSignature,
          orderId: order.id,
          orderNumber: order.orderNumber,
          clientSecret: intent.clientSecret,
          amountCents: intent.amountCents,
          currency: intent.currency,
        })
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
    [items, shipping]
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
    failedSignatureRef.current = null
    preparePayment(signature)
  }

  const handlePaid = () => {
    if (!orderCtx) return
    navigate(`/checkout/confirmation?orderId=${orderCtx.orderId}`, { replace: true })
  }

  // Carrello vuoto: c'è niente da pagare.
  if (items.length === 0) {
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
                  onBack={() => goToStep(2)}
                  onPaid={handlePaid}
                />
              ) : null}
            </div>
          </div>
        </div>

        <aside className="border-border bg-black-800 border-t lg:border-t-0">
          <OrderSummary editable={step !== 3} />
        </aside>
      </div>
    </div>
  )
}
