import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

/** Schermata di caricamento: al posto del vecchio `null` che lasciava la
 *  pagina (navbar + footer) con il contenuto vuoto ad ogni hard refresh. */
function SessionLoading() {
  return (
    <div
      className="bg-background flex min-h-screen items-center justify-center"
      role="status"
      aria-live="polite"
    >
      <div className="w-56 text-center">
        <p className="font-mono text-[10px] tracking-[1.5px] text-muted-foreground uppercase">
          Verifica sessione…
        </p>
        <div className="bg-border mt-4 h-px w-full animate-pulse" />
      </div>
    </div>
  )
}

/** Il controllo della sessione è fallito per un problema di rete/server:
 *  non è un logout, quindi si propone un retry invece di mandare al login. */
function SessionError({ message, onRetry }) {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4">
      <div className="surface-card container-editor w-full max-w-md p-8 text-center">
        <p className="font-mono text-[11px] leading-relaxed text-red-500" role="alert">
          {message}
        </p>
        <button type="button" className="btn-primary mt-6 w-full" onClick={onRetry}>
          RIPROVA
        </button>
        <a
          href="/login"
          className="font-mono text-muted-foreground hover:text-foreground mt-4 inline-block text-[10px] tracking-[1.5px] uppercase transition-colors"
        >
          Vai al login
        </a>
      </div>
    </div>
  )
}

export default function ProtectedRoute() {
  const { user, loading, sessionError, retrySession } = useAuth()
  const location = useLocation()

  if (loading) return <SessionLoading />

  if (sessionError) {
    return <SessionError message={sessionError} onRetry={retrySession} />
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}
