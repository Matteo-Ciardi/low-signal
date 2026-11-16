import { Link } from 'react-router-dom'

/**
 * Pagina 404: qualsiasi URL inesistente (o link vecchio) deve finire qui con
 * una via d'uscita, non su una pagina vuota.
 */
export default function NotFound() {
  return (
    <div className="bg-background flex min-h-[70vh] items-center justify-center px-4 pt-20">
      <div className="text-center">
        <p className="font-display text-primary text-[clamp(4rem,14vw,9rem)] leading-none">404</p>
        <p className="text-muted-foreground mt-4 font-mono text-[11px] tracking-[1.5px] uppercase">
          Segnale non trovato — questa pagina non esiste
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link to="/" className="btn-primary inline-block px-8">
            HOME
          </Link>
          <Link
            to="/collections"
            className="border-border text-foreground hover:bg-white/5 inline-block border px-8 py-3 font-mono text-[10px] tracking-[1.5px] uppercase transition-colors"
          >
            COLLEZIONI
          </Link>
        </div>
      </div>
    </div>
  )
}
