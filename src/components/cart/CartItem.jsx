import { Minus, Plus } from 'lucide-react'
import { useLocation } from 'react-router-dom'

import { useCart } from '@/context/CartContext'
import { formatEur } from '@/services/checkout'

export default function CartItem({ item }) {
  const { setQuantity, removeItem } = useCart()
  const location = useLocation()

  // Durante il checkout il carrello non è modificabile: cambiare quantità o
  // rimuovere un articolo cambierebbe la firma dell'ordine già preparato e
  // lo step di pagamento si ritroverebbe con un PaymentElement diverso.
  const locked = location.pathname.startsWith('/checkout')

  const atMax =
    Number.isFinite(item.stockQuantity) && item.quantity >= item.stockQuantity

  const decrease = () => {
    if (item.quantity <= 1) removeItem(item.key)
    else setQuantity(item.key, item.quantity - 1)
  }

  const increase = () => setQuantity(item.key, item.quantity + 1)

  return (
    <div className="border-border flex gap-4 border-b pb-5">
      {/* IMMAGINE */}
      <div className="bg-muted h-24 w-20 shrink-0 overflow-hidden">
        {item.image ? (
          <img src={item.image} alt={item.name} className="h-full w-full" />
        ) : null}
      </div>

      {/* DETTAGLI */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* RIGA HEADER: nome + REMOVE */}
        <div className="flex items-start justify-between gap-3">
          <p className="text-foreground font-body min-w-0 flex-1 truncate text-xs leading-4 font-bold tracking-[1.44px] uppercase">
            {item.name}
          </p>

          <button
            type="button"
            onClick={() => removeItem(item.key)}
            disabled={locked}
            aria-label={`Rimuovi ${item.name} dal carrello`}
            className="text-muted-foreground font-mono shrink-0 text-[10px] leading-4 tracking-[1.2px] uppercase transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-muted-foreground"
          >
            Remove
          </button>
        </div>

        <p className="text-muted-foreground font-mono mt-1 text-xs leading-4 tracking-[1.2px] uppercase">
          SZ: {item.size}
        </p>

        <div className="mt-3 flex items-center justify-between gap-3">
          {/* QUANTITÀ */}
          <div className="border-border flex h-[26px] items-center gap-2 border">
            <button
              type="button"
              onClick={decrease}
              disabled={locked}
              aria-label={`Riduci quantità di ${item.name}`}
              className="text-foreground flex h-6 w-6 items-center justify-center transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-foreground"
            >
              <Minus size={12} strokeWidth={1.5} />
            </button>

            <span className="text-foreground font-mono w-5 text-center text-xs leading-4">
              {item.quantity}
            </span>

            <button
              type="button"
              onClick={increase}
              disabled={locked || atMax}
              title={atMax ? 'Quantità massima disponibile' : undefined}
              aria-label={`Aumenta quantità di ${item.name}`}
              className="text-foreground flex h-6 w-6 items-center justify-center transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-foreground"
            >
              <Plus size={12} strokeWidth={1.5} />
            </button>
          </div>

          {/* PREZZO */}
          <span className="text-foreground font-mono shrink-0 text-sm leading-5 font-bold">
            {formatEur(item.price * item.quantity)}
          </span>
        </div>
      </div>
    </div>
  )
}
