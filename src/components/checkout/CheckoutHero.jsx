import { Lock } from 'lucide-react'

/** Testata della pagina checkout: breadcrumb, titolo, badge SSL e barra arancione. */
export default function CheckoutHero() {
  return (
    <section>
      <div className="flex flex-col gap-6 pt-10 sm:pt-12 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-primary font-mono text-[9px] leading-[13.5px] font-bold tracking-[3.15px] uppercase">
            VOID SUPPLY / CHECKOUT
          </p>
          <h1 className="mt-6 font-display text-[clamp(3rem,6.2vw,6rem)] leading-[0.88] tracking-tight">
            CHECKOUT
          </h1>
        </div>

        <div className="flex items-center gap-2 pb-3 text-muted-foreground">
          <Lock size={12} strokeWidth={1.5} aria-hidden="true" />
          <span className="font-mono text-[9px] tracking-[1.8px] uppercase">SSL SECURED</span>
        </div>
      </div>

      <div className="mt-6 h-1 w-full bg-primary" />
    </section>
  )
}
