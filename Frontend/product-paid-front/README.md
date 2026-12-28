# Product Store: frontend

Single-page React app where a customer picks a product and pays for it with a credit card. For the whole project (architecture, security, API and deployment), see the [main README](../../README.md).

**Stack:** React 19, TypeScript, Vite, Redux Toolkit, CSS Modules, Jest and Testing Library.

## Run it locally

You need Node.js 24 or later and the [backend](../../README.md#run-it-locally) running on http://localhost:3000.

```bash
cp .env.example .env.local    # fill in the payment gateway values
npm ci
npm run dev
```

The app opens on http://localhost:5173, and Vite forwards `/api` to the backend.

| Variable | Value |
| --- | --- |
| `VITE_API_BASE_URL` | Base path of the API, `/api` by default |
| `VITE_PAYMENT_GATEWAY_URL` | Sandbox URL of the payment gateway |
| `VITE_PAYMENT_GATEWAY_PUBLIC_KEY` | Sandbox **public** key |

Every `VITE_` variable is visible in the browser, so private keys must never be placed here.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Checks the types and builds the app into `dist` |
| `npm run preview` | Serves the built app |
| `npm run lint` | Runs oxlint |
| `npm test` | Runs the tests |
| `npm run test:ci` | Runs the tests with coverage and fails below 85% |

## Structure

```text
src/
├── app/             Redux store and typed hooks
├── features/
│   ├── products/    Product page and stock
│   ├── categories/  Category filter
│   ├── checkout/    Card and delivery form, summary, order and refresh recovery
│   └── transaction/ Payment, status polling and result
├── shared/          HTTP client, configuration, formatting and common UI
└── test/            Test setup and helpers
```

The checkout step lives in Redux (`checkout.step`), so there is no router.

## Card data

- The card number, CVC and expiry date live only in the form's local state. They never reach Redux, browser storage or our backend.
- The card is encrypted in the browser and exchanged for a token directly with the payment gateway.
- The token, brand and last four digits stay in Redux and are lost on a refresh, so the customer enters the card again.

## Recovering from a refresh

The product, quantity, installments, delivery details, and order and payment ids are kept in `localStorage` for 30 minutes since the last change. On load they are validated and, if there is an order, the backend is asked for its real status.

| Refresh during | Result |
| --- | --- |
| Form or summary | Back to the form with everything but the card. An unchanged order is reused. |
| Payment in progress | The same payment is checked again, without a second charge. |
| Final status | The same result is shown. |

The delivery details are deleted when the payment is approved, and everything else when the checkout is closed.
