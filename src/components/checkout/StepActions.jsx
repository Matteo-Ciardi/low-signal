import { ArrowRight } from 'lucide-react'

/**
 * Riga di azioni in fondo a ogni step: pulsante CONTINUE arancione
 * + link di ritorno, entrambi dal design dei frame Checkout 1-3.
 */
export default function StepActions({
  label = 'CONTINUE',
  onBack,
  backLabel = '← BACK',
  onClick,
  disabled = false,
  loading = false,
  backDisabled = false,
  type = 'submit',
}) {
  return (
    <div className="mt-10 flex flex-wrap items-center gap-6">
      <button
        type={type}
        onClick={onClick}
        disabled={disabled || loading}
        className="bg-primary text-primary-foreground inline-flex h-12 items-center gap-3 px-10 font-body text-xs font-bold tracking-[3px] uppercase transition-colors hover:bg-orange-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? 'LOADING…' : label}
        <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
      </button>

      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          disabled={backDisabled}
          className="font-mono text-[10px] tracking-[1.5px] text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-muted-foreground"
        >
          {backLabel}
        </button>
      ) : null}
    </div>
  )
}
