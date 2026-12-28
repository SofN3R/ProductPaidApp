import { setupStore } from '../../app/store.ts'
import { transactionCreated } from '../transaction/transactionSlice.ts'
import {
  cardTokenized,
  checkoutReset,
  checkoutStarted,
  deliverySubmitted,
  selectCheckoutCard,
  selectCheckoutCustomer,
  selectCheckoutDelivery,
  selectCheckoutProductId,
  selectCheckoutQuantity,
  selectCheckoutStep,
} from './checkoutSlice.ts'
import type { Customer, Delivery, TokenizedCard } from './checkoutSlice.ts'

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

const card: TokenizedCard = {
  token: 'card-token',
  brand: 'VISA',
  lastFour: '4242',
  installments: 1,
}

const started = checkoutStarted({ productId: 'product-1', quantity: 2 })
const delivered = deliverySubmitted({ customer, delivery })
const tokenized = cardTokenized(card)

describe('checkoutSlice', () => {
  it('opens the details step for the chosen product', () => {
    const store = setupStore()
    store.dispatch(started)

    expect(selectCheckoutStep(store.getState())).toBe('details')
    expect(selectCheckoutProductId(store.getState())).toBe('product-1')
    expect(selectCheckoutQuantity(store.getState())).toBe(2)
  })

  it.each([
    ['delivery first', [delivered, tokenized]],
    ['card first', [tokenized, delivered]],
  ])('reaches the summary only with both parts: %s', (_order, [first, second]) => {
    const store = setupStore()
    store.dispatch(started)

    store.dispatch(first)
    expect(selectCheckoutStep(store.getState())).toBe('details')

    store.dispatch(second)
    expect(selectCheckoutStep(store.getState())).toBe('summary')
    expect(selectCheckoutCustomer(store.getState())).toEqual(customer)
    expect(selectCheckoutDelivery(store.getState())).toEqual(delivery)
    expect(selectCheckoutCard(store.getState())).toEqual(card)
  })

  it('shows the result and forgets the card once the transaction exists', () => {
    const store = setupStore()
    store.dispatch(started)
    store.dispatch(delivered)
    store.dispatch(tokenized)
    store.dispatch(transactionCreated({ id: 'transaction-1' }))

    expect(selectCheckoutStep(store.getState())).toBe('result')
    expect(selectCheckoutCard(store.getState())).toBeNull()
  })

  it('returns to the initial state on reset', () => {
    const store = setupStore()
    store.dispatch(started)
    store.dispatch(checkoutReset())

    expect(store.getState()).toEqual(setupStore().getState())
  })
})
