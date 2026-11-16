import { BrowserRouter, Routes, Route } from 'react-router-dom'

import { AuthProvider } from './context/AuthContext'
import { AlertProvider } from './context/AlertContext'
import { CartProvider } from './context/CartContext'
import AlertBanner from '@/components/AlertBanner'
import ScrollToTop from '@/components/ScrollToTop'
import ErrorBoundary from '@/components/ErrorBoundary'
import GlobalErrorHandler from '@/components/GlobalErrorHandler'
import { configError } from '@/services/api'

import GlobalLayout from '@/layouts/GlobalLayout'
import Homepage from '@/pages/Homepage'
import Collections from '@/pages/Collections'
// Pagine rimosse: le rotte corrispondenti sono commentate qui sotto.
// import Lookbook from '@/pages/Lookbook'
// import About from '@/pages/About'
import Signup from './pages/Signup'
import Login from './pages/Login'
import AuthLayout from './layouts/AuthLayout'
import Product from './pages/Product'
import Dashboard from './pages/Dashboard'
import Checkout from './pages/Checkout'
import OrderConfirmation from './pages/OrderConfirmation'
import NotFound from './pages/NotFound'
import ProtectedRoute from './components/ProtectedRoute'

/**
 * Configurazione errata in produzione (es. VITE_API_URL in http://):
 * invece di far crashare il modulo a schermo bianco, spieghiamo cosa manca.
 */
function ConfigErrorScreen({ message }) {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4">
      <div className="surface-card container-editor w-full max-w-lg p-8">
        <h2 className="font-display text-2xl tracking-tight uppercase">
          CONFIGURAZIONE <span className="text-primary">MANCANTE</span>
        </h2>
        <p className="text-muted-foreground mt-4 font-mono text-[11px] leading-relaxed">
          L'applicazione non può partire con questa configurazione. Controlla le
          variabili d'ambiente nel file <code className="text-foreground">.env</code>{' '}
          (vedi <code className="text-foreground">.env.example</code> e la sezione
          Environment del README).
        </p>
        <p className="border-border text-foreground mt-4 border p-3 font-mono text-[10px] break-all">
          {message}
        </p>
      </div>
    </div>
  )
}

export default function App() {
  if (configError) {
    return <ConfigErrorScreen message={configError} />
  }

  return (
    <>
      <AuthProvider>
        <AlertProvider>
          <CartProvider>
            <BrowserRouter>
              <ScrollToTop />
              <ErrorBoundary>
                <Routes>
                  <Route element={<AuthLayout />}>
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/login" element={<Login />} />
                  </Route>
                  <Route element={<GlobalLayout />}>
                    <Route index element={<Homepage />} />
                    <Route path="/collections" element={<Collections />} />
                    {/* <Route path="/lookbook" element={<Lookbook />} /> */}
                    {/* <Route path="/about" element={<About />} /> */}
                    <Route path="/product/:slug" element={<Product />} />
                    <Route element={<ProtectedRoute />}>
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/checkout" element={<Checkout />} />
                      <Route path="/checkout/confirmation" element={<OrderConfirmation />} />
                    </Route>
                    {/* URL inesistente: pagina 404 con link di uscita, mai
                        navbar + contenuto vuoto. */}
                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              </ErrorBoundary>
              <AlertBanner />
              <GlobalErrorHandler />
            </BrowserRouter>
          </CartProvider>
        </AlertProvider>
      </AuthProvider>
    </>
  )
}
