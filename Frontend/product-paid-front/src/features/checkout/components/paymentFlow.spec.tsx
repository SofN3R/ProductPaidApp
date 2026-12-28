import { act, createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { setupStore } from '../../../app/store.ts'
import {
  CARD_NUMBER,
  acceptAndPay,
  advance,
  button,
  callsTo,
  endCheckoutTest,
  fillCard,
  fillFields,
  lastBody,
  openDetails,
  openSummary,
  order,
  payment,
  routes,
  startCheckoutTest,
  textbox,
  tokenizeMock,
  calls,
  nextYear,
} from '../../../test/checkoutFlow.tsx'
import type { Reply } from '../../../test/checkoutFlow.tsx'
import { buildProduct } from '../../../test/productFactory.ts'
import { POLL_INTERVAL_MS, POLL_LIMIT_MS } from '../../transaction/api/pollPayment.ts'
import { CardTokenizationError } from '../api/tokenizeCard.ts'

jest.mock('../api/tokenizeCard.ts', () => ({
  ...jest.requireActual<object>('../api/tokenizeCard.ts'),
  tokenizeCard: jest.fn(),
}))

describe('Payment flow', () => {
  beforeEach(startCheckoutTest)
  afterEach(endCheckoutTest)

  it('shows the amounts of the backend and pays only after accepting both contracts', async () => {
    const { user } = await openSummary()
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent(/Base fee\s*COP\s5,000/)
    expect(dialog).toHaveTextContent(/Delivery fee\s*COP\s8,000/)
    expect(dialog).toHaveTextContent(/Total\s*COP\s202,900/)

    const terms = await screen.findByRole('checkbox', { name: /terms and conditions/ })
    const personalData = screen.getByRole('checkbox', { name: /personal data/ })
    expect(terms).not.toBeChecked()
    expect(personalData).not.toBeChecked()
    expect(screen.getByRole('link', { name: 'terms and conditions' })).toHaveAttribute(
      'href',
      'https://docs.test/terms',
    )

    await user.click(terms)
    expect(button(/^Pay COP/)).toBeDisabled()
    await user.click(personalData)
    await user.click(button(/^Pay COP/))

    expect(await screen.findByText('Payment successful')).toBeInTheDocument()
    expect(lastBody('POST /orders/order-1/payments')).toEqual({
      cardToken: 'card-token',
      installments: 1,
      acceptanceToken: 'terms-1',
      personalDataAuthToken: 'data-1',
    })
  })

  it('reloads the products after the payment', async () => {
    const { store, user } = await openSummary()
    await acceptAndPay(user)
    await screen.findByText('Payment successful')
    routes['GET /products'] = () => ({ body: [buildProduct({ stockQuantity: 2 })] })
    await user.click(button('Back to the store'))

    expect(await screen.findByText('2 in stock')).toBeInTheDocument()
    expect(store.getState().checkout).toEqual(setupStore().getState().checkout)
    expect(store.getState().transaction.id).toBeNull()
  })

  it('never puts the card data in the store or in a request to the backend', async () => {
    const { store, user } = await openDetails()
    const history: string[] = []
    store.subscribe(() => history.push(JSON.stringify(store.getState())))
    await user.click(button('Continue'))
    await screen.findByRole('dialog', { name: 'Order summary' })
    await acceptAndPay(user)
    await screen.findByText('Payment successful')

    const everything = [...history, ...calls.map((call) => call.body)].join()
    for (const secret of [CARD_NUMBER, '4242 4242', `12/${nextYear}`, '987']) {
      expect(everything).not.toContain(secret)
    }
  })

  it('creates one order even if the form is sent twice', async () => {
    await openDetails()
    const form = button('Continue').closest('form')!
    fireEvent.submit(form)
    fireEvent.submit(form)
    await screen.findByRole('dialog', { name: 'Order summary' })

    expect(tokenizeMock).toHaveBeenCalledTimes(1)
    expect(callsTo('POST /orders')).toHaveLength(1)
    expect(lastBody('POST /orders')).toEqual({
      customer: { email: 'ana@example.com', phoneNumber: '3001234567' },
      items: [{ productId: 'product-1', quantity: 1 }],
      delivery: {
        country: 'Colombia',
        city: 'Bogotá',
        department: 'Cundinamarca',
        address: 'Calle 1 # 2-3',
        customerFullName: 'Ana Gomez',
        customerPhone: '3001234567',
      },
    })
  })

  it.each([
    ['unavailable', 'couldn’t reach the payment service'],
    ['rejected', 'card details weren’t accepted'],
  ] as const)('keeps the form and allows a retry when the card is %s', async (reason, text) => {
    tokenizeMock.mockRejectedValueOnce(new CardTokenizationError(reason))
    const { user } = await openDetails()
    await user.click(button('Continue'))

    expect(await screen.findByRole('alert')).toHaveTextContent(text)
    expect(textbox('Card number')).toHaveValue('4242 4242 4242 4242')
    expect(callsTo('POST /orders')).toHaveLength(0)

    await user.click(button('Try again'))
    expect(await screen.findByRole('dialog', { name: 'Order summary' })).toBeInTheDocument()
  })

  it('does not ask for the card again when only the order failed', async () => {
    routes['POST /orders'] = () => ({ status: 500, body: { message: 'Unable to create' } })
    const { user } = await openDetails()
    await user.click(button('Continue'))

    expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t create your order')
    expect(screen.queryByRole('textbox', { name: 'Card number' })).not.toBeInTheDocument()
    expect(screen.getByText(/Ending in 4242/)).toBeInTheDocument()

    routes['POST /orders'] = () => ({ body: order })
    await user.click(button('Try again'))
    await screen.findByRole('dialog', { name: 'Order summary' })
    expect(tokenizeMock).toHaveBeenCalledTimes(1)
  })

  it('offers empty card fields to use another card', async () => {
    routes['POST /orders'] = () => ({ status: 400, body: { message: 'Invalid' } })
    const { user } = await openDetails()
    await user.click(button('Continue'))
    expect(await screen.findByRole('alert')).toHaveTextContent('details weren’t accepted')

    await user.click(button('Use another card'))
    expect(textbox('Card number')).toHaveValue('')
    expect(textbox('CVC')).toHaveValue('')
  })

  it('returns to the products when the stock ran out before the order', async () => {
    routes['POST /orders'] = () => ({ status: 409, body: { available: 0 } })
    const { user } = await openDetails()
    await user.click(button('Continue'))

    expect(await screen.findByRole('alert')).toHaveTextContent('no longer available')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(callsTo('GET /products')).toHaveLength(2)

    await user.click(button('Dismiss'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('ignores a token that arrives after closing the checkout', async () => {
    let finish = () => {}
    tokenizeMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () =>
            resolve({ token: 'late', brand: 'VISA', lastFour: '4242', installments: 1 })
        }),
    )
    const { store, user } = await openDetails()
    await user.click(button('Continue'))
    await user.click(button('Close'))
    finish()
    await advance(0)

    expect(store.getState().checkout.card).toBeNull()
    expect(callsTo('POST /orders')).toHaveLength(0)
  })

  it('creates another order only when the delivery changes', async () => {
    const { user } = await openSummary()
    await user.click(button('Edit'))
    await user.click(button('Continue'))
    await screen.findByRole('dialog', { name: 'Order summary' })
    expect(callsTo('POST /orders')).toHaveLength(1)

    await user.click(button('Edit'))
    fillFields({ City: 'Medellín' })
    await user.click(button('Continue'))
    await waitFor(() => expect(callsTo('POST /orders')).toHaveLength(2))
  })

  it('lets the customer load the contracts again', async () => {
    const working = routes['GET /payments/acceptance-contracts']
    routes['GET /payments/acceptance-contracts'] = () => ({
      status: 502,
      body: { code: 'PAYMENT_PROVIDER_UNAVAILABLE' },
    })
    const { user } = await openSummary()
    expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t load the terms')
    expect(button(/^Pay COP/)).toBeDisabled()

    routes['GET /payments/acceptance-contracts'] = working
    await user.click(button('Load them again'))
    expect(await screen.findAllByRole('checkbox')).toHaveLength(2)
  })

  it('stays open while the payment is being sent', async () => {
    let answer = (_reply: Reply) => {}
    routes['POST /orders/order-1/payments'] = () =>
      new Promise<Reply>((resolve) => {
        answer = resolve
      })
    const { user } = await openSummary()
    await acceptAndPay(user)

    expect(button('Processing…')).toBeDisabled()
    expect(button('Close')).toBeDisabled()
    const dialog = screen.getByRole<HTMLDialogElement>('dialog')
    const cancel = createEvent('cancel', dialog, { cancelable: true })
    fireEvent(dialog, cancel)
    expect(cancel.defaultPrevented).toBe(true)
    act(() => dialog.close())
    expect(screen.getByRole('dialog', { name: 'Order summary' })).toBeInTheDocument()

    answer({ body: payment })
    await advance(0)
    expect(await screen.findByText('Payment successful')).toBeInTheDocument()
  })

  it('retries a declined payment with the same order, another card and new contracts', async () => {
    routes['GET /payments/payment-1'] = () => ({
      body: { ...payment, status: 'DECLINED', statusMessage: 'Insufficient funds' },
    })
    const { user } = await openSummary()
    await acceptAndPay(user)
    expect(await screen.findByText('Payment declined')).toBeInTheDocument()
    expect(screen.getByText('Insufficient funds')).toBeInTheDocument()

    await user.click(button('Try again'))
    expect(textbox('Card number')).toHaveValue('')
    expect(textbox('City')).toHaveValue('Bogotá')

    routes['GET /payments/payment-1'] = () => ({ body: { ...payment, status: 'APPROVED' } })
    tokenizeMock.mockResolvedValueOnce({
      token: 'second-token',
      brand: 'MASTERCARD',
      lastFour: '4444',
      installments: 1,
    })
    fillCard()
    await user.click(button('Continue'))
    await acceptAndPay(user)

    expect(await screen.findByText('Payment successful')).toBeInTheDocument()
    expect(callsTo('POST /orders')).toHaveLength(1)
    expect(lastBody('POST /orders/order-1/payments')).toMatchObject({
      cardToken: 'second-token',
      acceptanceToken: 'terms-2',
      personalDataAuthToken: 'data-2',
    })
  })

  it('offers to check again, never to pay again, when it takes too long', async () => {
    routes['GET /payments/payment-1'] = () => ({ body: payment })
    const { user } = await openSummary()
    await acceptAndPay(user)
    expect(await screen.findByText('Processing your payment…')).toBeInTheDocument()

    await advance(POLL_LIMIT_MS)
    expect(screen.getByText('We’re confirming your payment')).toBeInTheDocument()
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.queryByRole('button', { name: /pay|try again/i })).not.toBeInTheDocument()

    routes['GET /payments/payment-1'] = () => ({ body: { ...payment, status: 'APPROVED' } })
    await user.click(button('Check again'))
    await advance(0)
    expect(await screen.findByText('Payment successful')).toBeInTheDocument()
  })

  it('stops checking the payment when the window closes', async () => {
    routes['GET /payments/payment-1'] = () => ({ body: payment })
    const { user } = await openSummary()
    await acceptAndPay(user)
    await screen.findByText('Processing your payment…')
    await user.click(button('Close'))
    const checks = callsTo('GET /payments/payment-1').length

    await advance(POLL_INTERVAL_MS * 3)
    expect(callsTo('GET /payments/payment-1')).toHaveLength(checks)
  })

  it('follows the payment that is already in progress', async () => {
    routes['POST /orders/order-1/payments'] = () => ({
      status: 409,
      body: { code: 'PAYMENT_IN_PROGRESS', paymentId: 'payment-1' },
    })
    const { user } = await openSummary()
    await acceptAndPay(user)

    expect(await screen.findByText('Payment successful')).toBeInTheDocument()
  })

  it.each([
    [400, 'INVALID_PAYMENT_REQUEST', 'details weren’t accepted'],
    [422, 'PAYMENT_REJECTED', 'didn’t accept the payment'],
  ])('asks for the card again after %i %s', async (status, code, text) => {
    routes['POST /orders/order-1/payments'] = () => ({ status, body: { code } })
    const { user } = await openSummary()
    await acceptAndPay(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(text)
    expect(textbox('Card number')).toHaveValue('')
    expect(textbox('City')).toHaveValue('Bogotá')
  })

  it('creates a new order when the backend does not find it', async () => {
    routes['POST /orders/order-1/payments'] = () => ({
      status: 404,
      body: { code: 'ORDER_NOT_FOUND' },
    })
    const { user } = await openSummary()
    await acceptAndPay(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t find your order')

    await user.click(button('Continue'))
    await screen.findByRole('dialog', { name: 'Order summary' })
    expect(callsTo('POST /orders')).toHaveLength(2)
  })

  it.each([
    ['ORDER_ALREADY_PAID', 'already paid'],
    ['STOCK_UNAVAILABLE', 'no longer available'],
  ])('returns to the updated products after %s', async (code, text) => {
    routes['POST /orders/order-1/payments'] = () => ({ status: 409, body: { code } })
    const { user } = await openSummary()
    await acceptAndPay(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(text)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(callsTo('GET /products')).toHaveLength(2)
  })

  it.each<[string, Reply]>([
    ['a network failure', new TypeError('Failed to fetch')],
    ['a server error', { status: 500, body: { code: 'PAYMENT_REPOSITORY_ERROR' } }],
  ])('retries the same order with new contracts after %s', async (_case, reply) => {
    routes['POST /orders/order-1/payments'] = () => reply
    const { user } = await openSummary()
    await acceptAndPay(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t confirm your payment')
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
    expect(await screen.findByRole('checkbox', { name: /personal data/ })).not.toBeChecked()

    routes['POST /orders/order-1/payments'] = () => ({ body: payment })
    await acceptAndPay(user)
    expect(await screen.findByText('Payment successful')).toBeInTheDocument()
    expect(callsTo('POST /orders')).toHaveLength(1)
    expect(lastBody('POST /orders/order-1/payments')).toMatchObject({
      acceptanceToken: 'terms-2',
    })
  })
})
