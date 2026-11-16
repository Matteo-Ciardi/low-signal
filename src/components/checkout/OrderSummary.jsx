import { Check } from 'lucide-react'

import { useCart } from '@/context/CartContext'
import { formatEur } from '@/services/checkout'

/**
 * Pannello riassuntivo del carrello: righe prodotto, totali e garanzie.
 *
 * `payableCents` è l'importo in centesimi calcolato dal backend sul
 * PaymentIntent: quando è disponibile è lui a fare fede nel riquadro TOTAL e
 * sul bottone di pagamento, così ciò che si vede coincide con ciò che viene
 * addebitato (anche se il carrello contiene prezzi vecchi).
 */
export default function OrderSummary({ editable = true, payableCents = null }) {
  const { items, total, setQuantity } = useCart()
  const subtotal = total
  const payableAmount = payableCents != null ? payableCents / 100 : null

  return (
    <div className="px-6 pt-10 pb-12 sm:px-8">
      <p className="text-primary font-mono text-[9px] leading-[13.5px] font-bold tracking-[2.7px]">
        ORDER SUMMARY
      </p>

      <ul className="mt-6 flex flex-col gap-6">
        {items.map((item) => (
          <li key={item.key} className="relative flex gap-4">
            <div className="bg-black-700 h-20 w-16 shrink-0 overflow-hidden">
              {item.image ? (
                <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
              ) : null}
            </div>

            <span className="bg-primary text-background absolute -top-2 left-[52px] z-10 flex h-5 w-5 items-center justify-center font-mono text-[9px] font-bold">
              {item.quantity}
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-foreground truncate font-body text-xs font-bold tracking-[0.96px] uppercase">
                {item.name}
              </p>
              <p className="mt-1 font-mono text-[9px] tracking-[0.9px] uppercase text-muted-foreground">
                SZ: {item.size}
              </p>

              <div className="border-border mt-3 flex h-[26px] w-fit items-center border">
                <button
                  type="button"
                  aria-label={`Riduci quantità di ${item.name}`}
                  onClick={() => setQuantity(item.key, item.quantity - 1)}
                  disabled={!editable}
                  className="text-muted-foreground hover:text-primary h-full w-[22px] text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                >
                  −
                </button>
                <span className="text-foreground w-8 text-center font-mono text-[10px]">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  aria-label={`Aumenta quantità di ${item.name}`}
                  onClick={() => setQuantity(item.key, item.quantity + 1)}
                  disabled={
                    !editable ||
                    (Number.isFinite(item.stockQuantity) &&
                      item.quantity >= item.stockQuantity)
                  }
                  title={
                    Number.isFinite(item.stockQuantity) &&
                    item.quantity >= item.stockQuantity
                      ? 'Quantità massima disponibile'
                      : undefined
                  }
                  className="text-muted-foreground hover:text-primary h-full w-[22px] text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <span className="text-foreground font-mono text-sm font-bold">
              {formatEur(item.price * item.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <div className="border-border mt-8 border-t pt-6">
        <dl className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <dt className="font-mono text-[9px] tracking-[1.8px] uppercase text-muted-foreground">
              SUBTOTAL
            </dt>
            <dd className="text-foreground font-mono text-xs font-bold">{formatEur(subtotal)}</dd>
          </div>

          <div className="flex items-center justify-between">
            <dt className="font-mono text-[9px] tracking-[1.8px] uppercase text-muted-foreground">
              SHIPPING
            </dt>
            <dd className="text-primary font-mono text-xs font-bold">FREE</dd>
          </div>
        </dl>
      </div>

      <div className="border-border mt-6 border-t pt-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[2px] uppercase text-foreground">
              TOTAL
            </p>
            <p className="mt-1 font-mono text-[8px] tracking-[0.8px] uppercase text-muted-foreground">
              EUR INCL. TAX
            </p>
            {payableAmount != null && payableAmount !== subtotal ? (
              <p className="text-primary mt-1 font-mono text-[8px] tracking-[0.8px] uppercase">
                Importo calcolato dal server
              </p>
            ) : null}
          </div>
          <p className="text-foreground font-mono text-2xl font-bold">
            {formatEur(payableAmount ?? subtotal)}
          </p>
        </div>
      </div>

      <ul className="mt-8 flex flex-col gap-2">
        {['3-YEAR STRUCTURAL GUARANTEE ON ALL PIECES.', 'FREE RETURNS WITHIN 30 DAYS.'].map(
          (text) => (
            <li key={text} className="flex items-start gap-3">
              <Check size={10} strokeWidth={2} className="text-primary mt-0.5 shrink-0" />
              <span className="font-mono text-[9px] leading-[14.625px] text-muted-foreground">
                {text}
              </span>
            </li>
          )
        )}
      </ul>
    </div>
  )
}
