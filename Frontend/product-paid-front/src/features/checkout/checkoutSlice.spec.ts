import { setupStore } from '../../app/store.ts'
import { transactionCreated, transactionRetried } from '../transaction/transactionSlice.ts'
import {
  cardDiscarded,
  cardTokenized,
  checkoutInterrupted,
  checkoutReset,
  checkoutStarted,
  deliverySubmitted,
  detailsReopened,
  formEdited,
  noticeDismissed,
  orderCreated,
  selectCheckoutCard,
  selectCheckoutDelivery,
  selectCheckoutNotice,
  selectCheckoutOrder,
  selectCheckoutProductId,
  selectCheckoutQuantity,
  selectCheckoutStep,
} from './checkoutSlice.ts'
import type { CheckoutNotice, Customer, Delivery, Order, TokenizedCard } from './checkoutSlice.ts'
import type { DeliveryFormValues } from './validation/checkoutForm.ts'

const customer: Customer = { email: 'jane@example.com', phoneNumber: '3000000000' }

const delivery: Delivery = {
  country: 'Colombia',
  city: 'Bogotá',
  department: 'Cundinamarca',
  locality: 'Chapinero',
  address: 'Calle 1 # 2-3',
  postalCode: '110111',
  unitDetails: 'Apt 101',
  customerFullName: 'Jane Doe',
  customerPhone: '3000000000',
}

const form: DeliveryFormValues = {
  installments: '1',
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  phone: '3000000000',
  country: 'Colombia',
  department: 'Cundinamarca',
  city: 'Bogotá',
  locality: 'Chapinero',
  address: 'Calle 1 # 2-3',
  unitDetails: 'Apt 101',
  postalCode: '110111',
}

const card: TokenizedCard = {
  token: 'card-token',
  brand: 'VISA',
  lastFour: '4242',
  installments: 1,
}

const order: Order = {
  id: 'order-1',
  itemsSubtotalCop: 379800,
  baseFeeCop: 5000,
  deliveryFeeCop: 8000,
  totalAmountCop: 392800,
}

const started = checkoutStarted({ productId: 'product-1', quantity: 2 })
const delivered = deliverySubmitted()
const filled = formEdited(form)
const tokenized = cardTokenized(card)
const ordered = orderCreated(order)

function storeAtSummary() {
  const store = setupStore()
  for (const action of [started, filled, delivered, tokenized, ordered]) store.dispatch(action)
  return store
}

describe('checkoutSlice', () => {
  it('opens the details step for the chosen product', () => {
    const store = setupStore()
    store.dispatch(started)

    expect(selectCheckoutStep(store.getState())).toBe('details')
    expect(selectCheckoutProductId(store.getState())).toBe('product-1')
    expect(selectCheckoutQuantity(store.getState())).toBe(2)
  })

  it.each([
    ['the order arrives last', [delivered, tokenized, ordered]],
    ['the card arrives last', [delivered, ordered, tokenized]],
  ])('reaches the summary only with every part: %s', (_case, [first, second, third]) => {
    const store = setupStore()
    store.dispatch(started)
    store.dispatch(filled)

    store.dispatch(first)
    expect(selectCheckoutStep(store.getState())).toBe('details')

    store.dispatch(second)
    expect(selectCheckoutStep(store.getState())).toBe('details')

    store.dispatch(third)
    expect(selectCheckoutStep(store.getState())).toBe('summary')
    expect(store.getState().checkout.customer).toEqual(customer)
    expect(selectCheckoutDelivery(store.getState())).toEqual(delivery)
    expect(selectCheckoutCard(store.getState())).toEqual(card)
    expect(selectCheckoutOrder(store.getState())).toEqual(order)
  })

  it('keeps the order when the same details are sent again', () => {
    const store = storeAtSummary()
    store.dispatch(detailsReopened())
    expect(selectCheckoutStep(store.getState())).toBe('details')

    store.dispatch(formEdited({ phone: '300 000 0000' }))
    store.dispatch(delivered)
    expect(selectCheckoutStep(store.getState())).toBe('summary')
    expect(selectCheckoutOrder(store.getState())).toEqual(order)
  })

  it.each([
    ['the delivery', { city: 'Medellín' }],
    ['the customer', { email: 'ana@example.com' }],
  ])('discards the order when %s changes', (_case, change) => {
    const store = storeAtSummary()
    store.dispatch(detailsReopened())
    store.dispatch(formEdited(change))
    store.dispatch(delivered)

    expect(selectCheckoutOrder(store.getState())).toBeNull()
    expect(selectCheckoutStep(store.getState())).toBe('details')
  })

  it('discards the order when another product or quantity is chosen', () => {
    const store = storeAtSummary()
    store.dispatch(checkoutStarted({ productId: 'product-1', quantity: 3 }))

    expect(selectCheckoutOrder(store.getState())).toBeNull()
  })

  it('retries a payment with the same order and delivery but another card', () => {
    const store = storeAtSummary()
    store.dispatch(transactionCreated({ id: 'transaction-1' }))
    store.dispatch(transactionRetried())

    expect(store.getState().checkout).toMatchObject({
      step: 'details',
      card: null,
      delivery,
      order,
    })
    expect(store.getState().transaction.id).toBeNull()
  })

  it('forgets only the card when the customer wants to use another one', () => {
    const store = storeAtSummary()
    store.dispatch(cardDiscarded())

    expect(store.getState().checkout).toMatchObject({ card: null, delivery, order })
  })

  it.each<[CheckoutNotice, object]>([
    ['detailsRejected', { step: 'details', card: null, order, delivery }],
    ['paymentRejected', { step: 'details', card: null, order, delivery }],
    ['orderNotFound', { step: 'details', card, order: null, delivery }],
    ['orderAlreadyPaid', { step: 'product', card: null, order: null, delivery: null }],
    ['productUnavailable', { step: 'product', card: null, order: null, delivery: null }],
  ])('goes back to the right place after %s', (notice, expected) => {
    const store = storeAtSummary()
    store.dispatch(checkoutInterrupted(notice))
    expect(store.getState().checkout).toMatchObject({ ...expected, notice })

    store.dispatch(noticeDismissed())
    expect(selectCheckoutNotice(store.getState())).toBeNull()
  })

  it('shows the result and forgets the card once the transaction exists', () => {
    const store = storeAtSummary()
    store.dispatch(transactionCreated({ id: 'transaction-1' }))

    expect(selectCheckoutStep(store.getState())).toBe('result')
    expect(selectCheckoutCard(store.getState())).toBeNull()
  })

  it('returns to the initial state on reset', () => {
    const store = storeAtSummary()
    store.dispatch(checkoutReset())

    expect(store.getState()).toEqual(setupStore().getState())
  })
})
