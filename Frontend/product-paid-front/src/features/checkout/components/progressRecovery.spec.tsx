import { screen, waitFor } from '@testing-library/react'
import {
  acceptAndPay,
  button,
  callsTo,
  endCheckoutTest,
  fillCard,
  fillFields,
  openDetails,
  openSummary,
  order,
  payment,
  refresh,
  renderApp,
  routes,
  startCheckoutTest,
  textbox,
} from '../../../test/checkoutFlow.tsx'
import type { Reply } from '../../../test/checkoutFlow.tsx'
import { PROGRESS_KEY, PROGRESS_LIFETIME_MS } from '../persistence/progressStorage.ts'

jest.mock('../api/tokenizeCard.ts', () => ({
  ...jest.requireActual<object>('../api/tokenizeCard.ts'),
  tokenizeCard: jest.fn(),
}))

const ORDER = 'GET /orders/order-1'
const PAYMENT = 'GET /payments/payment-1'
const PAY = 'POST /orders/order-1/payments'

const saved = () => localStorage.getItem(PROGRESS_KEY)

function savedOrder(lastPayment: { id: string; status: string } | null = null) {
  return {
    ...order,
    status: 'PENDING',
    items: [{ productId: 'product-1', quantity: 1 }],
    lastPayment,
  }
}

describe('Progress recovery', () => {
  beforeEach(() => {
    startCheckoutTest()
    routes[ORDER] = () => ({ body: savedOrder() })
  })
  afterEach(endCheckoutTest)

  it('recovers the form without the card', async () => {
    const view = await openDetails()
    fillFields({ Address: 'Carrera 7 # 8-9' })
    refresh(view)

    expect(textbox('Address')).toHaveValue('Carrera 7 # 8-9')
    expect(textbox('City')).toHaveValue('Bogotá')
    for (const name of ['Name on card', 'Card number', 'Expiry date', 'CVC']) {
      expect(textbox(name)).toHaveValue('')
    }
    expect(screen.getByText(/we don’t save your card details/)).toBeInTheDocument()
    expect(callsTo(ORDER)).toHaveLength(0)
  })

  it('goes from the summary to the form and uses the same order', async () => {
    const view = await openSummary()
    const { user } = refresh(view)

    expect(await screen.findByText(/we don’t save your card details/)).toBeInTheDocument()
    expect(textbox('City')).toHaveValue('Bogotá')

    fillCard()
    await user.click(button('Continue'))
    await screen.findByRole('dialog', { name: 'Order summary' })
    expect(await screen.findByRole('checkbox', { name: /personal data/ })).not.toBeChecked()
    expect(callsTo('POST /orders')).toHaveLength(1)
  })

  it('creates another order when the delivery changes after the refresh', async () => {
    const { user } = refresh(await openSummary())
    await screen.findByText(/we don’t save your card details/)

    fillCard()
    fillFields({ City: 'Medellín' })
    await user.click(button('Continue'))
    await screen.findByRole('dialog', { name: 'Order summary' })
    expect(callsTo('POST /orders')).toHaveLength(2)
  })

  it('does not reuse the order when the delivery changed before the refresh', async () => {
    const view = await openSummary()
    await view.user.click(button('Edit'))
    fillFields({ City: 'Medellín' })
    const { user } = refresh(view)

    expect(textbox('City')).toHaveValue('Medellín')
    fillCard()
    await user.click(button('Continue'))
    await screen.findByRole('dialog', { name: 'Order summary' })
    expect(callsTo('POST /orders')).toHaveLength(2)
  })

  it('follows a payment that was sent just before the refresh', async () => {
    routes[PAY] = () => new Promise<Reply>(() => {})
    const view = await openSummary()
    await acceptAndPay(view.user)

    routes[ORDER] = () => ({ body: savedOrder({ id: 'payment-1', status: 'PENDING' }) })
    refresh(view)
    expect(await screen.findByText('Payment successful')).toBeInTheDocument()
    expect(callsTo(PAY)).toHaveLength(1)
  })

  it('follows a payment that was being processed', async () => {
    routes[PAYMENT] = () => ({ body: payment })
    const view = await openSummary()
    await acceptAndPay(view.user)
    await screen.findByText('Processing your payment…')

    routes[ORDER] = () => ({ body: savedOrder({ id: 'payment-1', status: 'PENDING' }) })
    refresh(view)
    expect(await screen.findByText('Processing your payment…')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Card number' })).not.toBeInTheDocument()
  })

  it('shows an approved payment again without keeping the delivery', async () => {
    const view = await openSummary()
    await acceptAndPay(view.user)
    await screen.findByText('Payment successful')
    expect(saved()).not.toMatch(/Ana|Calle|Bogot|example/)

    routes[ORDER] = () => ({ body: savedOrder({ id: 'payment-1', status: 'APPROVED' }) })
    const { user } = refresh(view)
    expect(await screen.findByText('Payment successful')).toBeInTheDocument()

    await user.click(button('Back to the store'))
    expect(saved()).toBeNull()
  })

  it('retries a declined payment with the same order after the refresh', async () => {
    routes[PAYMENT] = () => ({ body: { ...payment, status: 'DECLINED' } })
    const view = await openSummary()
    await acceptAndPay(view.user)
    await screen.findByText('Payment declined')

    routes[ORDER] = () => ({ body: savedOrder({ id: 'payment-1', status: 'DECLINED' }) })
    const second = refresh(view)
    expect(await screen.findByText('Payment declined')).toBeInTheDocument()
    await second.user.click(button('Try again'))

    // Already on the form: the old result must not come back.
    const { user } = refresh(second)
    expect(await screen.findByRole('textbox', { name: 'City' })).toHaveValue('Bogotá')
    routes[PAYMENT] = () => ({ body: { ...payment, status: 'APPROVED' } })
    fillCard()
    await user.click(button('Continue'))
    await acceptAndPay(user)
    expect(await screen.findByText('Payment successful')).toBeInTheDocument()
    expect(callsTo('POST /orders')).toHaveLength(1)
  })

  it.each<[string, Reply]>([
    ['a network failure', new TypeError('Failed to fetch')],
    ['a server error', { status: 500, body: { code: 'ORDER_REPOSITORY_ERROR' } }],
  ])('keeps the progress and allows to try again after %s', async (_case, reply) => {
    const view = await openSummary()
    const before = saved()
    routes[ORDER] = () => reply
    const { user } = refresh(view)

    expect(await screen.findByText('We couldn’t load your order')).toBeInTheDocument()
    expect(saved()).toBe(before)

    routes[ORDER] = () => ({ body: savedOrder() })
    await user.click(button('Try again'))
    expect(await screen.findByRole('textbox', { name: 'City' })).toHaveValue('Bogotá')
  })

  it.each([
    [404, 'ORDER_NOT_FOUND'],
    [400, 'INVALID_ORDER_REQUEST'],
  ])('starts from zero after %i %s', async (status, code) => {
    const view = await openSummary()
    routes[ORDER] = () => ({ status, body: { code } })
    refresh(view)

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(saved()).toBeNull()
  })

  it('opens the store when the progress expired', async () => {
    const view = await openDetails()
    jest.setSystemTime(Date.now() + PROGRESS_LIFETIME_MS)
    refresh(view)

    expect(await screen.findByRole('button', { name: 'Pay with credit card' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(saved()).toBeNull()
  })

  it('deletes the progress when the checkout is closed', async () => {
    const { user } = await openDetails()
    expect(saved()).not.toBeNull()

    await user.click(button('Close'))
    expect(saved()).toBeNull()
  })

  it('saves nothing before a checkout starts', async () => {
    renderApp()
    await screen.findByRole('button', { name: 'Pay with credit card' })
    expect(localStorage).toHaveLength(0)
  })

  it('never saves the card or any token', async () => {
    const write = jest.spyOn(Storage.prototype, 'setItem')
    routes[PAYMENT] = () => ({ body: { ...payment, status: 'DECLINED' } })
    const view = await openDetails()
    fillFields({ 'Name on card': 'Card Holder' })
    await view.user.click(button('Continue'))
    await screen.findByRole('dialog', { name: 'Order summary' })
    await acceptAndPay(view.user)
    await screen.findByText('Payment declined')
    await view.user.click(button('Try again'))
    fillCard()

    const writes = write.mock.calls.map(([, value]) => value)
    write.mockRestore()
    expect(writes.length).toBeGreaterThan(3)
    const allowed = ['form', 'orderId', 'paymentId', 'productId', 'quantity', 'savedAt']
    for (const value of writes) {
      expect(Object.keys(JSON.parse(value) as object).sort()).toEqual(allowed)
      expect(value).not.toMatch(/4242|987|12\/|Card Holder|VISA|token|terms-|data-/i)
    }
  })
})
