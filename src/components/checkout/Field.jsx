export const labelClass =
  'block font-mono text-[9px] leading-[13.5px] tracking-[2.25px] uppercase text-muted-foreground'

export const inputClass =
  'h-[50px] w-full border border-border bg-black-700 px-4 font-body text-sm text-foreground ' +
  'placeholder:text-muted-foreground/50 transition-colors focus:border-primary'

/** Label + control + eventuale messaggio di errore, come dal design. */
export default function Field({ label, htmlFor, error, className = '', children }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
      </label>
      <div className="mt-2">{children}</div>
      {error ? (
        <p className="mt-1 font-mono text-[11px] leading-tight text-red-500">{error}</p>
      ) : null}
    </div>
  )
}
