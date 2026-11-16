import axios from 'axios'

const apiUrl = import.meta.env.VITE_API_URL

/**
 * Errore di configurazione rilevato a runtime: invece di buttare un errore a
 * livello di modulo (che lascerebbe l'utente su una pagina bianca prima che
 * React monti), lo esponiamo e App mostra una schermata leggibile.
 * A tempo di build il controllo equivalente e' in vite.config.js (checkEnv).
 */
export const configError =
  import.meta.env.PROD && apiUrl && !apiUrl.startsWith('https://')
    ? `[Security] VITE_API_URL deve usare HTTPS in produzione. Ricevuto: "${apiUrl}"`
    : null

const api = axios.create({
  baseURL: apiUrl,
  withCredentials: true,
  // Senza timeout una richiesta bloccata lascia l'utente su una schermata
  // "in caricamento" per sempre (vedi ProtectedRoute e i bottoni di login).
  timeout: 120000,
})

let accessToken = null
let isRefreshing = false
let failedQueue = []

/**
 * Notifica di sessione scaduta: quando il refresh fallisce davvero l'intera
 * UI deve tornare "disconnessa", altrimenti l'utente resta sembra loggato con
 * un token morto e ogni chiamata fallisce in silenzio.
 * AuthContext registra qui il proprio handler.
 */
let sessionExpiredHandler = null

export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = handler
}

const processQueue = (error, token) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(token)
  })
  failedQueue = []
}

export const setToken = (token) => {
  accessToken = token
}

const getXsrfToken = () => {
  // Il separatore puo' essere "; " oppure ";" senza spazio (valido secondo
  // RFC 6265): con la vecchia regex "(^| )" ogni POST protetto falliva in 403.
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/)
  return match ? match[1] : null
}

/**
 * true quando il backend ha risposto con un fallimento CSRF (l'unico 403 che
 * ha senso riprovare: un 403 di permesso non lo e').
 */
const isCsrfFailure = (error) => {
  const data = error?.response?.data
  const message =
    typeof data === 'string' ? data : (data?.error ?? data?.message)
  return typeof message === 'string' && /csrf/i.test(message)
}

/** Rimuove l'header XSRF in tutte le forme in cui axios puo' conservarlo. */
const clearXsrfHeader = (headers) => {
  delete headers['X-XSRF-TOKEN']
  delete headers['x-xsrf-token']
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  const xsrfToken = getXsrfToken()
  if (xsrfToken) {
    config.headers['X-XSRF-TOKEN'] = xsrfToken
  } else {
    // Senza cookie non c'e' nessun token valido da spedire: un valore vecchio
    // restato sull'oggetto di config farebbe scattare un 403 "invalid".
    clearXsrfHeader(config.headers)
  }
  // Serve all'interceptor delle risposte per capire se il token era presente
  config.xsrfAttached = Boolean(xsrfToken)
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // Il backend confronta il cookie XSRF-TOKEN con l'header: quando una
    // risposta precedente ha azzerato o ruotato il cookie, il valore gia'
    // in cache non corrisponde piu' e Spring risponde 403. Si riprova una
    // volta (due, perche' nel mezzo puo' scattare anche il refresh della
    // sessione) leggendo di nuovo il cookie: la stessa risposta 403 lo ha
    // (re)impostato, quindi il secondo tentativo passa.
    const xsrfRetries = originalRequest?._xsrfRetries ?? 0
    if (
      error.response?.status === 403 &&
      originalRequest &&
      xsrfRetries < 2 &&
      (!originalRequest.xsrfAttached || isCsrfFailure(error))
    ) {
      originalRequest._xsrfRetries = xsrfRetries + 1
      const freshToken = getXsrfToken()
      if (freshToken) {
        originalRequest.headers['X-XSRF-TOKEN'] = freshToken
      } else {
        clearXsrfHeader(originalRequest.headers)
      }
      return api(originalRequest)
    }

    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error)
    }

    const isAuthEndpoint = originalRequest.url.startsWith('/api/auth/')
    if (isAuthEndpoint) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then((token) => {
        // Anche le richieste messe in coda devono portarsi il guard: senza,
        // un secondo 401 rientrerebbe nel refresh e ne avvierebbe un altro.
        originalRequest._retry = true
        originalRequest.headers.Authorization = `Bearer ${token}`
        return api(originalRequest)
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const { data } = await api.post('/api/auth/refresh')
      accessToken = data.accessToken
      processQueue(null, accessToken)
      originalRequest.headers.Authorization = `Bearer ${accessToken}`
      return api(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError, null)
      accessToken = null
      // La sessione e' davvero finita: va azzerata anche nello stato React.
      sessionExpiredHandler?.()
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)

export default api
