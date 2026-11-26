import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { Check } from 'lucide-react'

import Field, { inputClass } from './Field'
import StepActions from './StepActions'

/** Step 01 — Contact: email, telefono e opt-in newsletter. */
export default function ContactStep({ contact, onContinue, onBack }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: contact })

  // Il prefill dall'arriva dell'account può arrivare al primo render:
  // in quel caso allineiamo il form prima che l'utente inizi a scrivere.
  useEffect(() => {
    reset(contact)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contact.email, contact.phone])

  const onSubmit = (data) => onContinue(data)

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h2 className="font-display text-foreground text-2xl leading-none tracking-tight uppercase">
        CONTACT
      </h2>

      <div className="mt-8 flex max-w-[512px] flex-col gap-5">
        <Field
          label="Email address"
          htmlFor="contact-email"
          error={errors.email?.message}
        >
          <input
            id="contact-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className={inputClass}
            {...register('email', {
              required: 'Email obbligatoria',
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: 'Indirizzo email non valido',
              },
            })}
          />
        </Field>

        <Field
          label="Phone number"
          htmlFor="contact-phone"
          error={errors.phone?.message}
        >
          <input
            id="contact-phone"
            type="tel"
            autoComplete="tel"
            placeholder="+39 000 000 0000"
            className={inputClass}
            {...register('phone', {
              required: 'Numero di telefono obbligatorio',
            })}
          />
        </Field>

        {/* <label className="flex cursor-pointer items-center gap-3 pt-2">
          <span className="relative block h-4 w-4 shrink-0">
            <input
              type="checkbox"
              className="border-border bg-black-700 peer h-4 w-4 cursor-pointer appearance-none checked:border-primary checked:bg-primary"
              {...register('newsletter')}
            />
            <Check
              size={10}
              strokeWidth={3}
              className="text-background pointer-events-none absolute inset-0 m-auto opacity-0 peer-checked:opacity-100"
              aria-hidden="true"
            />
          </span>
          <span className="font-body text-xs font-medium text-muted-foreground">
            Receive drop alerts and early access via email
          </span>
        </label> */}
      </div>

      <StepActions
        type="submit"
        label="CONTINUE"
        loading={isSubmitting}
        onBack={onBack}
        backLabel="← BACK TO SHOP"
      />
    </form>
  )
}
