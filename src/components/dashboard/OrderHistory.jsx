import { Link } from 'react-router-dom'

import { useMyOrders } from '@/hooks/useMyOrders'
import { formatEur } from '@/services/checkout'

/**
 * Badge dello stato di pagamento: stesse classi di statusClasses in
 * Collections.jsx, così lo stato di un ordine ha lo stesso linguaggio
 * visivo degli stati prodotto.
 */
const statusClasses = {
  PAID: 'bg-primary text-background',
  PENDING: 'bg-white/10 text-foreground',
  FAILED: 'bg-red-500 text-white',
  CANCELED: 'bg-white/10 text-muted-foreground',
}

/**
 * Data dell'ordine: il backend invia LocalDateTime ISO senza fuso
 * ("2025-03-15T14:30:00"), interpretato come ora locale dal browser.
 * Una data corrotta mostra "—" invece di "Invalid Date".
 */
function formatOrderDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function OrderRow({ order }) {
  const shipping = order.shippingAddress

  return (
    <li className="border-border border-b py-6">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <span className="text-foreground font-mono text-sm font-bold">
          #{order.orderNumber || order.id}
        </span>
        <span className="text-muted-foreground font-mono text-[9px] tracking-[1.8px] uppercase">
          {formatOrderDate(order.createdAt)}
        </span>
        <span
          className={`text-label inline-flex px-2 py-1 font-bold ${
            statusClasses[order.paymentStatus] ?? 'bg-card text-foreground'
          }`}
        >
          {order.paymentStatus}
        </span>
        <span className="text-foreground ml-auto font-mono text-sm font-bold">
          {formatEur(order.totalPrice)}
        </span>
      </div>

      {order.orderItems?.length ? (
        <ul className="mt-4 flex flex-col gap-2">
          {order.orderItems.map((item) => (
            <li
              key={item.id}
              className="flex items-baseline justify-between gap-4"
            >
              <span className="text-foreground min-w-0 truncate font-body text-xs tracking-[0.96px] uppercase">
                {item.productName}
                <span className="text-muted-foreground ml-2 font-mono text-[9px] tracking-[0.9px]">
                  SZ {item.size} · ×{item.quantity}
                </span>
              </span>
              <span className="text-muted-foreground shrink-0 font-mono text-xs">
                {formatEur(Number(item.productPrice) * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {shipping ? (
        <p className="text-muted-foreground mt-3 font-mono text-[9px] tracking-[1.8px] uppercase">
          Ship to: {shipping.street}, {shipping.postalCode} {shipping.city}
        </p>
      ) : null}
    </li>
  )
}

/**
 * Storico ordini dell'utente loggato: sezione del Dashboard con gli stati
 * di caricamento/errore/vuoto, nel linguaggio visivo di Collections.
 */
export default function OrderHistory() {
  const { orders, loading, error, refetch } = useMyOrders()

  const showEmpty = !loading && !error && orders.length === 0

  return (
    <section className="border-border mt-14 border-t pt-10">
      <div className="border-border flex items-baseline justify-between gap-4 border-b pb-4">
        <p className="text-primary font-mono text-[9px] font-bold tracking-[2.7px] uppercase">
          Order history
        </p>
        <p className="text-muted-foreground font-mono text-[9px] tracking-[1.8px] uppercase">
          {orders.length} {orders.length === 1 ? 'ordine' : 'ordini'}
        </p>
      </div>

      {loading && (
        <p className="text-primary animate-pulse py-10 text-center font-mono text-xs tracking-widest">
          LOADING ORDERS...
        </p>
      )}

      {error && (
        <div className="flex flex-col items-center justify-center gap-4 py-10 text-center">
          <div>
            <p className="mb-2 font-mono text-xs tracking-widest text-red-500">
              OFFLINE SIGNAL
            </p>
            <p className="text-muted text-sm">{error}</p>
          </div>
          <button type="button" className="btn-secondary" onClick={refetch}>
            RIPROVA
          </button>
        </div>
      )}

      {showEmpty && (
        <div className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-muted text-sm">Nessun ordine per ora.</p>
          <Link to="/collections" className="btn-secondary">
            SCOPRI LE COLLEZIONI
          </Link>
        </div>
      )}

      {!loading && !error && orders.length > 0 && (
        <ul className="mt-2 flex flex-col">
          {orders.map((order) => (
            <OrderRow key={order.id ?? order.orderNumber} order={order} />
          ))}
        </ul>
      )}
    </section>
  )
}
