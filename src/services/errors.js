/**
 * Unico punto di normalizzazione degli errori API per tutto il progetto.
 *
 * Contratto del backend: GlobalExceptionHandler risponde sempre con
 * { "error": "..." } (a volte con { "message": "..." }).
 *
 * Regole di utilizzo:
 * - gli errori NON bloccanti vanno mostrati all'utente con questo messaggio
 *   (toast AlertContext o stato locale della pagina): `console.error` da solo
 *   non e' mai l'unico esito di un fallimento visibile;
 * - gli errori di pagina (griglia, prodotto, checkout) usano lo stesso testo
 *   nello stato `error` del componente.
 */

/** Nessuna risposta dal server: rete assente, DNS, timeout. */
function isNetworkError(error) {
  return Boolean(error) && !error.response
}

/**
 * Crea un errore il cui messaggio va mostrato all'utente così com'è
 * (es. "Prodotto non più disponibile", "risposta inattesa del server").
 * Senza questo contrassegno getApiErrorMessage lo classificherebbe come
 * errore di rete e sostituirebbe il testo con "Impossibile contattare il
 * server", che è falso e fuorviante.
 *
 * @param {string} message
 * @returns {Error & { code: 'EUSERMESSAGE' }}
 */
export function userError(message) {
  const error = new Error(message)
  error.code = 'EUSERMESSAGE'
  return error
}

/**
 * Verifica che la risposta contenga una lista: se il server risponde con
 * altro (es. HTML, perché VITE_API_URL punta al frontend e l'SPA restituisce
 * index.html con 200), lancia subito invece di lasciar esplodere un
 * `.filter()` dentro il render di un componente.
 *
 * @param {unknown} data
 * @param {string} [message]
 * @returns {Array}
 */
export function expectArray(data, message = 'Il server ha risposto in un formato non previsto. Riprova più tardi.') {
  if (Array.isArray(data)) return data
  throw userError(message)
}

/**
 * Come expectArray ma per un singolo oggetto.
 *
 * @param {unknown} data
 * @param {string} [message]
 * @returns {object}
 */
export function expectObject(data, message = 'Il server ha risposto in un formato non previsto. Riprova più tardi.') {
  if (data && typeof data === 'object' && !Array.isArray(data)) return data
  throw userError(message)
}

/**
 * Traduce qualsiasi errore axios in un messaggio comprensibile per l'utente.
 * Non espone mai stringhe grezze di axios ("Request failed with status code 500").
 *
 * @param {unknown} error
 * @param {string} fallback messaggio quando l'errore non e' interpretabile
 * @returns {string}
 */
export function getApiErrorMessage(error, fallback = 'Si è verificato un errore. Riprova.') {
  if (!error) return fallback

  // Messaggi creati apposta per l'utente (expectArray, buildOrderItems, ...):
  // vanno mostrati per intero, non rimpiazzati con un generico errore di rete.
  if (error.code === 'EUSERMESSAGE' && typeof error.message === 'string' && error.message.trim()) {
    return error.message
  }

  if (isNetworkError(error)) {
    if (error.code === 'ECONNABORTED') {
      return 'Il server non risponde. Riprova tra qualche istante.'
    }
    return 'Impossibile contattare il server. Controlla la connessione e riprova.'
  }

  const data = error.response?.data
  const backendMessage =
    (typeof data?.error === 'string' && data.error.trim()) ||
    (typeof data?.message === 'string' && data.message.trim()) ||
    null

  if (backendMessage) return backendMessage

  switch (error.response?.status) {
    case 400:
      return 'Dati non validi. Controlla i campi inseriti.'
    case 401:
      return 'Sessione scaduta. Accedi di nuovo per continuare.'
    case 403:
      return 'Non hai i permessi per questa operazione.'
    case 404:
      return 'Risorsa non trovata.'
    case 409:
      return 'Operazione già completata o conflitto di stato.'
    case 429:
      return 'Troppe richieste. Riprova tra qualche istante.'
    default:
      return fallback
  }
}

/**
 * true solo quando il server ha risposto "non autenticato": e' l'unico caso
 * in cui conviene azzerare la sessione. Un errore di rete o un 500 NON
 * significano che l'utente e' scollegato.
 */
export function isAuthError(error) {
  const status = error?.response?.status
  return status === 401 || status === 403
}
