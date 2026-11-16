import { useAuth } from '@/context/AuthContext'
import { useAlert } from '@/context/AlertContext'
import { useNavigate } from 'react-router-dom'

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

  const displayName = [user?.name, user?.surname].filter(Boolean).join(' ')

  return (
    <>
      <section className="section-spacing container-editorial">
        <h1>
          DASH<span className="text-primary">BOARD</span>
        </h1>
        <p className="text-muted mt-4">
          Area riservata in costruzione. Qui troverai profilo, ordini e
          wishlist.
        </p>

        <div className="text-muted small mt-4">
          <p className="font-body text-foreground text-base font-bold">
            {displayName ? `Benvenuto, ${displayName}` : 'Benvenuto'}
          </p>
          <p>{user?.email}</p>
        </div>

        <button type="button" className="btn-secondary mt-6" onClick={handleLogout}>
          LOGOUT
        </button>
      </section>
    </>
  )
}
