import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { cwd } from 'node:process'
import path from 'path'

/**
 * Controllo delle variabili d'ambiente a tempo di build.
 *
 * Un build riuscito non garantisce che l'app funzioni: qui i problemi che
 * produrrebbero una pagina bianca o i pagamenti disabilitati vengono segnalati
 * (e per gli errori bloccanti fermati) PRIMA del deploy, invece che a runtime.
 */
function checkEnv(mode) {
  return {
    name: 'check-env',
    config(_, { command }) {
      if (command !== 'build') return

      const env = loadEnv(mode, cwd(), 'VITE_')
      const apiUrl = env.VITE_API_URL
      const stripeKey = env.VITE_STRIPE_PUBLISHABLE_KEY
      const problems = []

      if (apiUrl && !apiUrl.startsWith('https://')) {
        problems.push(
          `[env] VITE_API_URL deve usare HTTPS in produzione (ricevuto: "${apiUrl}").`
        )
      }

      if (problems.length > 0) {
        throw new Error(
          "Build interrotto: variabili d'ambiente non valide.\n" + problems.join('\n')
        )
      }

      if (!apiUrl) {
        console.warn(
          '[env] VITE_API_URL non impostata: le richieste API andranno in ' +
            'same-origin. Funziona solo se il sito e servito da un reverse ' +
            'proxy che instrada /api verso il backend.'
        )
      } else {
        console.log(`[env] VITE_API_URL = ${apiUrl}`)
      }

      if (!stripeKey) {
        console.warn(
          '[env] VITE_STRIPE_PUBLISHABLE_KEY non impostata: lo step di ' +
            'pagamento mostrera la schermata "Configurazione mancante".'
        )
      } else {
        console.log(
          `[env] VITE_STRIPE_PUBLISHABLE_KEY = ${stripeKey.slice(0, 8)}… (${stripeKey.startsWith('pk_test_') ? 'TEST' : 'LIVE'})`
        )
      }
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [checkEnv(mode), react(), tailwindcss()],

  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
}))
