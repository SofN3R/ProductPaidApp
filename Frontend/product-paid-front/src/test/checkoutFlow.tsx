import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import App from '../App.tsx'
import { setupStore } from '../app/store.ts'
import { tokenizeCard } from '../features/checkout/api/tokenizeCard.ts'
import { keepProgress } from '../features/checkout/persistence/keepProgress.ts'
import { buildProduct } from './productFactory.ts'

// Every spec that uses this file must mock `tokenizeCard`.
export const CARD_NUMBER = '4242424242424242'
export const nextYear = String((new Date().getFullYear() + 1) % 100).padStart(2, '0')
export const tokenizeMock = jest.mocked(tokenizeCard)

export const order = {
  id: 'order-1',
  itemsSubtotalCop: 189900,
  baseFeeCop: 5000,
  deliveryFeeCop: 8000,
  totalAmountCop: 202900,
  orderNumber: 'ORD-1',
}
export const payment = { id: 'payment-1', transactionNumber: 'PAY-1', status: 'PENDING', statusMessage: null }

export type Reply = { status?: number; body: unknown } | Error
type Handler = (body: unknown) => Reply | Promise<Reply>

export let routes: Record<string, Handler>
export let calls: { route: string; body: string }[]

export const callsTo = (route: string) => calls.filter((call) => call.route === route)
export const lastBody = (route: string): unknown => JSON.parse(callsTo(route).at(-1)?.body ?? 'null')

function mockBackend() {
  let contract = 0
  calls = []
  routes = {
    'GET /products': () => ({ body: [buildProduct()] }),
    'GET /categories': () => ({ body: [] }),
    'POST /orders': () => ({ body: order }),
    'GET /payments/acceptance-contracts': () => {
      contract += 1
      return {
        body: {
          termsAndConditions: { token: `terms-${contract}`, permalink: 'https://docs.test/terms' },
          personalDataAuthorization: {
            token: `data-${contract}`,
            permalink: 'https://docs.test/data',
          },
        },
      }
    },
    'POST /orders/order-1/payments': () => ({ body: payment }),
    'GET /payments/payment-1': () => ({ body: { ...payment, status: 'APPROVED' } }),
  }

  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const route = `${init?.method ?? 'GET'} ${url.replace('/api', '')}`
    const body = String(init?.body ?? '')
    calls.push({ route, body })

    const reply = await routes[route](body)
    if (reply instanceof Error) throw reply
    const status = reply.status ?? 200
    return { ok: status < 400, status, json: () => Promise.resolve(reply.body) }
  }) as unknown as typeof fetch
}

export const button = (name: string | RegExp) => screen.getByRole('button', { name })
export const textbox = (name: string) => screen.getByRole('textbox', { name })

export function fillFields(fields: Record<string, string>) {
  for (const [name, value] of Object.entries(fields)) {
    fireEvent.change(textbox(name), { target: { value } })
  }
}

export const fillCard = () =>
  fillFields({
    'Name on card': 'Ana Gomez',
    'Card number': CARD_NUMBER,
    'Expiry date': `12/${nextYear}`,
    CVC: '987',
  })

export const fillDelivery = () =>
  fillFields({
    'Full name': 'Ana Gomez',
    Email: 'ana@example.com',
    Phone: '300 123 4567',
    Address: 'Calle 1 # 2-3',
    City: 'Bogotá',
    Department: 'Cundinamarca',
  })

let stopSaving = () => {}

/** Starts the app like the browser does, with what an earlier visit left in the storage. */
export function renderApp() {
  const store = setupStore()
  stopSaving = keepProgress(store)
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
  const view = render(
    <Provider store={store}>
      <App />
    </Provider>,
  )
  return { store, user, ...view }
}

/** The page goes away without closing anything, and the app starts again. */
export function refresh(view: { unmount: () => void }) {
  stopSaving()
  view.unmount()
  return renderApp()
}

export async function openDetails() {
  const { store, user, ...view } = renderApp()
  await user.click(await screen.findByRole('button', { name: 'Pay with credit card' }))
  fillCard()
  fillDelivery()
  return { store, user, ...view }
}

export async function openSummary() {
  const view = await openDetails()
  await view.user.click(button('Continue'))
  await screen.findByRole('dialog', { name: 'Order summary' })
  return view
}

export const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms))

export async function acceptAndPay(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('checkbox', { name: /terms and conditions/ }))
  await user.click(screen.getByRole('checkbox', { name: /personal data/ }))
  await user.click(button(/^Pay COP/))
  await advance(0)
}

export function startCheckoutTest() {
  jest.useFakeTimers()
  localStorage.clear()
  mockBackend()
  tokenizeMock.mockReset().mockImplementation((_card, installments) =>
    Promise.resolve({ token: 'card-token', brand: 'VISA', lastFour: '4242', installments }),
  )
}

export function endCheckoutTest() {
  stopSaving()
  jest.useRealTimers()
}
