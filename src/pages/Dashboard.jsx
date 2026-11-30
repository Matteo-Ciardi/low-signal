import { User } from 'lucide-react'

import { useAuth } from '@/context/AuthContext'
import { useAlert } from '@/context/AlertContext'
import { useNavigate } from 'react-router-dom'

import OrderHistory from '@/components/dashboard/OrderHistory'

/** Label mono uppercase allineata a sinistra, come nel resto del sito. */
const fieldLabelClass =
  'font-mono text-[9px] leading-[13.5px] tracking-[2.25px] uppercase text-muted-foreground'

/**
 * Riga di un campo profilo: label a colonna fissa + valore, così nome,
 * cognome e email restano perfettamente incolonnati.
 */
function ProfileField({ label, value }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] items-baseline gap-4 border-b border-border py-4">
      <dt className={fieldLabelClass}>{label}</dt>
      <dd className="font-body text-sm break-words text-foreground sm:text-base">
        {value || '—'}
      </dd>
    </div>
  )
}

export default function Dashboard() {
  const { logout, user } = useAuth()
  const { showAlert } = useAlert()
  const navigate = useNavigate()

  // logout non lancia mai eccezioni (azzera comunque lo stato locale):
  // qui ci si occupa solo di avvisare se il server non ha confermato.
  const handleLogout = async () => {
    const serverConfirmed = await logout()
    if (!serverConfirmed) {
      showAlert('Disconnesso localmente: il server non ha risposto.')
    }
    navigate('/')
  }

  return (
    <section className="container-editorial section-spacing flex min-h-[70vh] flex-col">
      <h1>
        DASH<span className="text-primary">BOARD</span>
      </h1>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,20rem)_1fr] lg:gap-12">
        {/* Frame immagine profilo: solo placeholder, nessuna immagine per ora. */}
        <div className="surface-card flex aspect-square w-full max-w-80 flex-col items-center justify-center gap-4 lg:max-w-none">
          <User size={48} strokeWidth={1} className="text-muted-foreground" aria-hidden="true" />
          <span className={fieldLabelClass}>PROFILE</span>
        </div>

        <dl className="border-t border-border">
          <ProfileField label="Nome" value={user?.name} />
          <ProfileField label="Cognome" value={user?.surname} />
          <ProfileField label="Email" value={user?.email} />
        </dl>
      </div>

      {/* Storico ordini dell'utente: GET /orders/my. Il wrapper flex-1
          assorbe lo spazio residuo così il logout resta in fondo. */}
      <div className="flex-1">
        <OrderHistory />
      </div>

      {/* Logout in basso a destra. */}
      <div className="mt-10 flex justify-end">
        <button type="button" className="btn-secondary" onClick={handleLogout}>
          LOGOUT
        </button>
      </div>
    </section>
  )
}
