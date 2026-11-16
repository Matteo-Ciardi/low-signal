import { Component } from 'react'

/**
 * Rete di sicurezza globale: un errore di render non deve mai lasciare
 * l'utente su una pagina bianca. Cattura le eccezioni degli alberi figli
 * (rotte, context provider) e mostra una schermata con retry + home.
 *
 * Nota: non catta gli errori a livello di modulo (es. variabili d'ambiente
 * mancanti): per quello ci pensa il check di build in vite.config.js e
 * `configError` mostrato da App.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Errore non gestito nell\'interfaccia:', error, info)
  }

  handleRetry = () => {
    this.setState({ error: null })
  }

  handleReload = () => {
    window.location.assign('/')
  }

  render() {
    const { error } = this.state

    if (!error) return this.props.children

    return (
      <div
        className="bg-background flex min-h-screen items-center justify-center px-4"
        role="alert"
      >
        <div className="surface-card container-editor w-full max-w-md p-8 text-center">
          <h2 className="font-display text-2xl tracking-tight uppercase">
            SISTEMA <span className="text-primary">OFFLINE</span>
          </h2>
          <p className="text-muted-foreground mt-4 font-mono text-[11px] leading-relaxed">
            Qualcosa è andato storto durante la visualizzazione della pagina. I
            tuoi dati e il carrello sono al sicuro: puoi riprovare.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button type="button" className="btn-primary w-full" onClick={this.handleRetry}>
              RIPROVA
            </button>
            <button
              type="button"
              className="border-border text-muted-foreground hover:text-foreground w-full border py-3 font-mono text-[10px] tracking-[1.5px] uppercase transition-colors"
              onClick={this.handleReload}
            >
              TORNA ALLA HOME
            </button>
          </div>
          {import.meta.env.DEV && error?.message ? (
            <p className="text-muted-foreground mt-4 text-left font-mono text-[10px] break-all">
              {String(error.message)}
            </p>
          ) : null}
        </div>
      </div>
    )
  }
}
