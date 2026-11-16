import { Check } from 'lucide-react'

const STEPS = [
  { number: 1, code: '01', label: 'CONTACT' },
  { number: 2, code: '02', label: 'SHIPPING' },
  { number: 3, code: '03', label: 'PAYMENT' },
]

/**
 * Indicatore a 3 step. Lo step corrente è il chip arancione, quelli già
 * completati mostrano il check e possono essere riaperti, i successivi restano
 * disabilitati. `locked` blocca i chip quando il pagamento è in preparazione
 * o in conferma: cambiare passo in quel momento lascerebbe ordini orfani.
 */
export default function CheckoutStepper({ step, maxStep, locked = false, onStepChange }) {
  return (
    <div className="flex items-center overflow-x-auto pb-1">
      {STEPS.map((item, index) => {
        const isCurrent = step === item.number
        const isDone = step > item.number
        const canVisit = item.number <= maxStep && !locked

        return (
          <div key={item.code} className="flex shrink-0 items-center">
            {index > 0 ? <span className="bg-border h-px w-8 shrink-0" /> : null}

            <button
              type="button"
              onClick={() => canVisit && onStepChange(item.number)}
              disabled={!canVisit}
              aria-current={isCurrent ? 'step' : undefined}
              className={[
                'flex h-[34px] items-center gap-2.5 px-4 font-mono text-[10px] font-bold tracking-[2px] uppercase transition-colors',
                isCurrent
                  ? 'bg-primary text-background'
                  : isDone
                    ? 'text-foreground hover:text-primary'
                    : 'text-muted-foreground',
                canVisit && !isCurrent ? 'cursor-pointer' : 'cursor-default',
              ].join(' ')}
            >
              {isDone ? (
                <Check size={11} strokeWidth={2} aria-hidden="true" />
              ) : (
                <span>{item.code}</span>
              )}
              {item.label}
            </button>
          </div>
        )
      })}
    </div>
  )
}
