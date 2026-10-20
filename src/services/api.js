import axios from 'axios'

const apiUrl = import.meta.env.VITE_API_URL

if (import.meta.env.PROD && apiUrl && !apiUrl.startsWith('https://')) {
  throw new Error(
    '[Security] VITE_API_URL must use HTTPS in production. ' +
    `Received: "${apiUrl}"`
  )
}

const api = axios.create({
  baseURL: apiUrl,
  withCredentials: true,
})

let accessToken = null
let isRefreshing = false
let failedQueue = []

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
  const match = document.cookie.match(new RegExp('(^| )XSRF-TOKEN=([^;]+)'))
  return match ? match[2] : null
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  const xsrfToken = getXsrfToken()
  if (xsrfToken) {
    config.headers['X-XSRF-TOKEN'] = xsrfToken
  }
  // Serve all'interceptor delle risposte per capire se il token era presente
  config.xsrfAttached = Boolean(xsrfToken)
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // Il backend genera il cookie XSRF solo quando qualcuno usa davvero il
    // token: una richiesta autenticata lo cancella, quindi la prima
    // POST protetta (es. /orders) finisce in 403 e al contempo imposta il
    // cookie. Riproviamo una sola volta con il token appena ricevuto.
    if (
      error.response?.status === 403 &&
      originalRequest &&
      !originalRequest.xsrfAttached &&
      !originalRequest.xsrfRetried
    ) {
      originalRequest.xsrfRetried = true
      const freshToken = getXsrfToken()
      if (freshToken) {
        originalRequest.headers['X-XSRF-TOKEN'] = freshToken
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
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)

export default api
