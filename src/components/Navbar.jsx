import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Menu, ShoppingBag, X, User } from 'lucide-react'

import { navigation } from '@/data/navigation'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'

/**
 * Pulsante icona: il tocco è piccolo (24px), quindi l'area cliccabile viene
 * allargata e soprattutto l'icona diventa un vero `<button>` con nome
 * accessibile (prima era un `<svg>` con onClick, invisibile da tastiera e
 * per i lettori di schermo).
 */
function IconButton({ label, onClick, children, ...buttonProps }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      {...buttonProps}
      className="-m-2 flex h-11 w-11 items-center justify-center transition-colors hover:text-primary"
    >
      {children}
    </button>
  )
}

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const { user } = useAuth()
  const { openCart, count } = useCart()
  const navigate = useNavigate()
  const location = useLocation()

  const getNavLinkClass = ({ isActive }) =>
    `cursor-pointer font-mono text-sm leading-relaxed tracking-widest transition-colors
      ${isActive ? 'text-primary' : 'hover:text-primary'}`

  // Gestione dinamica del click sul profilo con redirect intelligente
  const handleProfileClick = () => {
    if (user) {
      navigate('/dashboard')
    } else {
      navigate('/login', { state: { from: location } })
    }
  }

  const cartLabel =
    count > 0
      ? `Apri il carrello, ${count} ${count === 1 ? 'articolo' : 'articoli'}`
      : 'Apri il carrello, carrello vuoto'

  const cartIcon = (
    <span className="relative">
      <ShoppingBag size={22} strokeWidth={1.5} aria-hidden="true" />
      {count > 0 ? (
        <span
          aria-hidden="true"
          className="bg-primary text-background absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[9px] leading-none font-bold"
        >
          {count > 9 ? '9+' : count}
        </span>
      ) : null}
    </span>
  )

  return (
    <>
      <nav className="bg-background relative">
        {/* MOBILE NAVBAR (Risolto con griglia a 3 colonne simmetriche) */}
        <div className="container-editorial grid h-13 grid-cols-3 items-center py-1 lg:hidden">
          {/* Colonna Sinistra */}
          <div className="flex justify-start">
            <IconButton
              label={isOpen ? 'Chiudi menu' : 'Apri menu'}
              aria-expanded={isOpen}
              aria-controls="mobile-menu"
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? (
                <X size={22} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Menu size={22} strokeWidth={1.5} aria-hidden="true" />
              )}
            </IconButton>
          </div>

          {/* Colonna Centrale (Matematicamente perfetta al centro) */}
          <div className="flex justify-center text-center">
            <NavLink
              to="/"
              className="font-display text-foreground text-xl font-normal whitespace-nowrap"
            >
              LOW SIGNAL
            </NavLink>
          </div>

          {/* Colonna Destra */}
          <div className="flex justify-end gap-2">
            <IconButton
              label={user ? 'Vai alla tua area personale' : 'Accedi al profilo'}
              onClick={handleProfileClick}
            >
              <User size={22} strokeWidth={1.5} aria-hidden="true" />
            </IconButton>
            <IconButton label={cartLabel} onClick={openCart}>
              {cartIcon}
            </IconButton>
          </div>
        </div>

        {/* MOBILE MENU DROPDOWN */}
        {isOpen && (
          <div
            id="mobile-menu"
            className="mobile-menu-border bg-background"
          >
            <div className="container-editorial flex flex-col gap-3 py-4">
              {navigation.map((link) => (
                <NavLink
                  to={link.path}
                  key={link.label}
                  onClick={() => setIsOpen(false)}
                  className={getNavLinkClass}
                >
                  {link.label}
                </NavLink>
              ))}
            </div>
          </div>
        )}

        {/* DESKTOP NAVBAR (Inclusa icona profilo bilanciata) */}
        <div className="container-editorial hidden grid-cols-3 items-center py-3 lg:grid">
          {/* Colonna Sinistra */}
          <div className="flex gap-8">
            {navigation.map((link) => (
              <NavLink
                to={link.path}
                key={link.label}
                className={getNavLinkClass}
              >
                {link.label}
              </NavLink>
            ))}
          </div>

          {/* Colonna Centrale */}
          <div className="flex justify-center">
            <NavLink
              to="/"
              className="font-display text-foreground text-xl font-normal"
            >
              LOW SIGNAL
            </NavLink>
          </div>

          {/* Colonna Destra */}
          <div className="flex justify-end gap-2">
            <IconButton
              label={user ? 'Vai alla tua area personale' : 'Accedi al profilo'}
              onClick={handleProfileClick}
            >
              <User size={22} strokeWidth={1.5} aria-hidden="true" />
            </IconButton>
            <IconButton label={cartLabel} onClick={openCart}>
              {cartIcon}
            </IconButton>
          </div>
        </div>
      </nav>
    </>
  )
}
