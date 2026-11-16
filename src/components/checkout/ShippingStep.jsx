import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { ChevronDown } from 'lucide-react'

import Field, { inputClass } from './Field'
import StepActions from './StepActions'
import { COUNTRIES } from '@/services/checkout'

const selectClass =
  'h-[50px] w-full appearance-none border border-border bg-black-700 px-4 pr-10 font-body text-sm text-foreground transition-colors focus:border-primary'

/** Step 02 — Shipping: indirizzo di consegna. */
export default function ShippingStep({ shipping, onContinue, onBack }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: shipping })

  useEffect(() => {
    reset(shipping)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shipping.firstName, shipping.lastName])

  const onSubmit = (data) => onContinue(data)

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <h2 className="font-display text-2xl leading-none tracking-tight uppercase text-foreground">
        SHIPPING
      </h2>

      <div className="mt-8 flex max-w-[512px] flex-col gap-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="ship-first-name" error={errors.firstName?.message}>
            <input
              id="ship-first-name"
              type="text"
              autoComplete="given-name"
              placeholder="Jordan"
              className={inputClass}
              {...register('firstName', { required: 'Nome obbligatorio' })}
            />
          </Field>

          <Field label="Last name" htmlFor="ship-last-name" error={errors.lastName?.message}>
            <input
              id="ship-last-name"
              type="text"
              autoComplete="family-name"
              placeholder="Blake"
              className={inputClass}
              {...register('lastName', { required: 'Cognome obbligatorio' })}
            />
          </Field>
        </div>

        <Field label="Street address" htmlFor="ship-street" error={errors.street?.message}>
          <input
            id="ship-street"
            type="text"
            autoComplete="address-line1"
            placeholder="123 Industrial Ave"
            className={inputClass}
            {...register('street', { required: 'Indirizzo obbligatorio' })}
          />
        </Field>

        <Field
          label="Apartment, suite, unit (optional)"
          htmlFor="ship-apt"
          error={errors.apt?.message}
        >
          <input
            id="ship-apt"
            type="text"
            autoComplete="address-line2"
            placeholder="Apt 4B"
            className={inputClass}
            {...register('apt')}
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="City" htmlFor="ship-city" error={errors.city?.message}>
            <input
              id="ship-city"
              type="text"
              autoComplete="address-level2"
              placeholder="New York"
              className={inputClass}
              {...register('city', { required: 'Città obbligatoria' })}
            />
          </Field>

          <Field label="State / Province" htmlFor="ship-province" error={errors.province?.message}>
            <input
              id="ship-province"
              type="text"
              autoComplete="address-level1"
              placeholder="NY"
              className={inputClass}
              {...register('province', {
                // Obbligatoria per TUTTI i paesi: il backend la salva su
                // Address.province con @NotBlank, quindi un valore vuoto fa
                // fallire la creazione dell'ordine (e la risposta arriva come
                // 401 "sessione scaduta", fuorviante per l'utente).
                required: 'Provincia/stato obbligatoria',
              })}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Postal code" htmlFor="ship-postal-code" error={errors.postalCode?.message}>
            <input
              id="ship-postal-code"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="10001"
              className={`${inputClass} font-mono`}
              {...register('postalCode', { required: 'CAP obbligatorio' })}
            />
          </Field>

          <Field label="Country" htmlFor="ship-country" error={errors.country?.message}>
            <div className="relative">
              <select
                id="ship-country"
                className={selectClass}
                {...register('country', { required: 'Paese obbligatorio' })}
              >
                {COUNTRIES.map((country) => (
                  <option key={country.name} value={country.name}>
                    {country.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                strokeWidth={1.5}
                className="text-muted-foreground pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>
          </Field>
        </div>

        <p className="text-primary font-mono text-[9px] leading-[13.5px] tracking-[0.9px]">
          FREE STANDARD SHIPPING ON ALL ORDERS.
        </p>
      </div>

      <StepActions type="submit" label="CONTINUE" loading={isSubmitting} onBack={onBack} />
    </form>
  )
}
