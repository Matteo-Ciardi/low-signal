import { NavLink } from 'react-router-dom'
import { footer } from '@/data/footer'

export default function Footer() {
  return (
    <>
      <div className="mobile-menu-border">
        <section className="container-editorial section-spacing justify-between lg:grid lg:grid-cols-2">
          {/* TITOLO FOOTER */}
          <div>
            <h4>LOW SIGNAL</h4>
            <p className="mt-4">
              Nessun compromesso. Creato per chi non ha paura di muoversi.
            </p>
          </div>

          {/* SEZIONE LINKS */}
          <section className="grid grid-cols-2 gap-y-8 pt-[clamp(2.5rem,5vw,5rem)] lg:grid-cols-4 lg:py-0">
            {footer.map(({ section, links }) => {
              return (
                // COLONNA LINKS
                <section key={section}>
                  <div>
                    <span className="text-mono text-label text-accent">
                      {section}
                    </span>
                  </div>
                  <ul className="mt-2 flex flex-col">
                    {links.map(({ label, href }) => {
                      const isExternal = href?.startsWith('http')

                      return isExternal ? (
                        <a
                          key={label}
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          className="py-2 text-xs"
                        >
                          {label}
                        </a>
                      ) : (
                        <NavLink key={label} to={href} className="py-2 text-xs">
                          {label}
                        </NavLink>
                      )
                    })}
                  </ul>
                </section>
              )
            })}
          </section>
        </section>

        {/* INFORMATIVA */}
        <section className="mobile-menu-border container-editorial mb-10 pt-4">
          <span className="text-mono">
            AVVERTENZA LEGALE — SITO REALIZZATO A SOLO SCOPO DIDATTICO E DI
            PORTFOLIO. LOW SIGNAL E' UN MARCHIO FITTIZIO: BRAND, CATALOGO,
            PRODOTTI, PREZZI E IMMAGINI SONO PURAMENTE INVENTATI E NON
            RAPPRESENTANO ALCUNA ATTIVITA' COMMERCIALE REALE. NESSUN ARTICOLO E'
            IN VENDITA, NESSUN ORDINE SARÀ EVASO E I PAGAMENTI, SIMULATI IN
            AMBIENTE DI TEST, NON COMPORTONO ALCUN ADDEBITO O TRASFERIMENTO DI
            FONDI.
          </span>
        </section>
      </div>
    </>
  )
}
