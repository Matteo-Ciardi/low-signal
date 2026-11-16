import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'
import api, { setToken, setSessionExpiredHandler } from '@/services/api'
import {
  expectObject,
  getApiErrorMessage,
  isAuthError,
  userError,
} from '@/services/errors'

const AuthContext = createContext(null)

const INVALID_PAYLOAD =
  'Il server ha risposto in un formato non previsto. Riprova più tardi.'

/**
 * Un payload di sessione valido deve contenere il token: se il server
 * risponde con altro (es. HTML dell'SPA quando VITE_API_URL punta al
 * frontend) l'app non deve presentarsi come "loggata" con un utente vuoto.
 *
 * @param {unknown} result
 * @returns {{accessToken: string}}
 */
function assertSessionPayload(result) {
  const payload = expectObject(result, INVALID_PAYLOAD)
  if (typeof payload.accessToken !== 'string' || !payload.accessToken) {
    throw userError(INVALID_PAYLOAD)
  }
  return payload
}

/**
 * Messaggio per un errore di autenticazione: il backend, quando risponde,
 * ha sempre la parola (credenziali errate, email gia' registrata, ...).
 * Solo un 401/400 senza corpo usca il messaggio di fallback; un errore di
 * rete o un 500 NON deve mai sembrare un problema di password.
 */
function authErrorMessage(error, fallback) {
  const data = error?.response?.data
  const backendMessage =
    (typeof data?.error === 'string' && data.error.trim()) ||
    (typeof data?.message === 'string' && data.message.trim()) ||
    null

  if (backendMessage) return backendMessage
  if (!error?.response) return getApiErrorMessage(error)
  if (error.response.status === 400 || error.response.status === 401) return fallback
  return getApiErrorMessage(error)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  /**
   * Errore non-autenticazione durante il controllo della sessione (rete
   * assente, backend 500): non significa "scollegato", quindi non azzeriamo
   * nulla e invece di reindirizzare al login mostriamo uno schermo con retry.
   */
  const [sessionError, setSessionError] = useState(null)

  // Incrementato a ogni login: un /api/auth/me lento che risponde dopo non
  // deve poter cancellare la sessione appena creata.
  const authChangeRef = useRef(0)

  const signup = async (userData) => {
    try {
      const response = await api.post('/api/auth/register', userData)
      return response.data
    } catch (error) {
      throw new Error(authErrorMessage(error, 'Errore durante la registrazione'), {
        cause: error,
      })
    }
  }

  const login = async (credentials) => {
    try {
      const response = await api.post('/api/auth/login', credentials, {
        withCredentials: true,
      })
      const result = assertSessionPayload(response.data)
      authChangeRef.current += 1
      setToken(result.accessToken)
      setUser({
        id: result.id,
        email: result.email,
        roles: result.roles,
        name: result.name,
        surname: result.surname,
      })
      setSessionError(null)

      return result
    } catch (error) {
      throw new Error(authErrorMessage(error, 'Email o password errati'), {
        cause: error,
      })
    }
  }

  /**
   * Logout best-effort: lo stato locale viene SEMPRE azzerato (l'utente si
   * aspetta di essere fuori), la chiamata al server e' informativa. Non
   * viene mai rilanciato l'errore axios grezzo.
   * @returns {Promise<boolean>} true se il server ha confermato
   */
  const logout = async () => {
    let serverConfirmed = true
    try {
      await api.post('/api/auth/logout', {}, { withCredentials: true })
    } catch (err) {
      console.error('Errore durante il logout sul server', err)
      serverConfirmed = false
    } finally {
      authChangeRef.current += 1
      setToken(null)
      setUser(null)
      setSessionError(null)
    }
    return serverConfirmed
  }

  // Ricontrollo su richiesta: il counter fa rieseguire l'effetto qui sotto.
  const [sessionRun, setSessionRun] = useState(0)

  useEffect(() => {
    let cancelled = false
    // Incrementato a ogni login: un /api/auth/me lento che risponde dopo non
    // deve poter cancellare la sessione appena creata.
    const stamp = authChangeRef.current

    // Il controllo vive dentro l'effetto (con `cancelled`) così che un
    // cambio di rotta o un login in corso non produca aggiornamenti tardivi.
    ;(async () => {
      try {
        const response = await api.get('/api/auth/me', {
          withCredentials: true,
        })
        if (cancelled || stamp !== authChangeRef.current) return

        const payload = assertSessionPayload(response.data)
        setToken(payload.accessToken)
        setUser({
          id: payload.id,
          email: payload.email,
          roles: payload.roles,
          name: payload.name,
          surname: payload.surname,
        })
      } catch (error) {
        if (cancelled || stamp !== authChangeRef.current) return

        if (isAuthError(error)) {
          // Sessione realmente assente o scaduta: niente utente, niente toast.
          setToken(null)
          setUser(null)
        } else {
          // Rete/timeout/500: non e' un logout, segnaliamo e lasciamo retry.
          console.error('Controllo sessione non riuscito:', error)
          setSessionError(getApiErrorMessage(error, 'Impossibile verificare la sessione.'))
        }
      } finally {
        if (!cancelled && stamp === authChangeRef.current) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [sessionRun])

  /**
   * Riprova il controllo della sessione mostrando di nuovo lo stato di
   * caricamento: usato dal pulsante RIPROVA di ProtectedRoute. Il reset
   * avviene qui (handler utente), non dentro l'effetto.
   */
  const retrySession = useCallback(() => {
    setLoading(true)
    setSessionError(null)
    setSessionRun((value) => value + 1)
  }, [])

  // Quando il refresh del token fallisce davvero, api.js avvisa qui: senza
  // questo collegamento l'utente resterebbe "loggato" con un token morto.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      authChangeRef.current += 1
      setToken(null)
      setUser(null)
      setSessionError('Sessione scaduta. Accedi di nuovo per continuare.')
    })
    return () => setSessionExpiredHandler(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, loading, sessionError, retrySession, signup, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
