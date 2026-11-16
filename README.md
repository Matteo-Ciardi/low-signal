# LOW SIGNAL

Editorial fashion ecommerce built with modern web technologies.

## Frontend

- React
- Vite
- Tailwind CSS
- React Router
- Axios
- Motion

## Backend

- Java
- Spring Boot
- Hibernate
- PostgreSQL

## Environment

Copy `.env.example` to `.env` and fill in the values:

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Backend base URL. Must be `https://` in production (the build fails otherwise). Leave empty only when the site is served behind a reverse proxy that routes `/api` to the backend on the same origin. |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (`pk_test_…`). Without it the payment step shows a "Configurazione mancante" message. |

Never put secrets (Stripe webhook secret, database credentials) in `VITE_*`
variables: they are bundled into the browser build. The Stripe webhook secret
belongs to the backend only (`STRIPE_WEBHOOK_SECRET`).

## Build & run

```bash
npm install
npm run dev       # development server
npm run build     # production build (validates the env vars above)
npm run preview   # serve the production build locally
npm run lint      # eslint
```

## Deploy (Vercel)

- `vercel.json` contains the SPA rewrite (`/* -> /index.html`) required for
  deep links and for Stripe's return URL on `/checkout/confirmation?orderId=…`.
  Without it a paid order would land on a 404.
- Set `VITE_API_URL` and `VITE_STRIPE_PUBLISHABLE_KEY` in the project settings.
- If frontend and backend are on different domains, the backend must send an
  explicit CORS origin (never `*`) with `Access-Control-Allow-Credentials: true`,
  and the auth + `XSRF-TOKEN` cookies must be `SameSite=None; Secure`.

## Status

Currently in active development.
