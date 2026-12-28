import { emptyDeliveryForm } from '../validation/checkoutForm.ts'
import {
  PROGRESS_KEY,
  PROGRESS_LIFETIME_MS,
  readProgress,
  writeProgress,
} from './progressStorage.ts'
import type { CheckoutProgress } from './progressStorage.ts'

const progress: CheckoutProgress = {
  productId: 'product-1',
  quantity: 2,
  form: { ...emptyDeliveryForm, city: 'Bogotá' },
  orderId: 'order-1',
  paymentId: 'payment-1',
}

const save = (value: unknown) => localStorage.setItem(PROGRESS_KEY, JSON.stringify(value))

describe('progressStorage', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => jest.restoreAllMocks())

  it('returns what was saved', () => {
    writeProgress(progress)
    expect(readProgress()).toEqual(progress)
  })

  it('returns nothing when there is nothing saved', () => {
    expect(readProgress()).toBeNull()
  })

  it('accepts a paid order without the form', () => {
    writeProgress({ ...progress, form: null })
    expect(readProgress()).toEqual({ ...progress, form: null })
  })

  it.each<[string, object]>([
    ['expired', { savedAt: Date.now() - PROGRESS_LIFETIME_MS }],
    ['saved in the future', { savedAt: Date.now() + 60_000 }],
    ['without a date', { savedAt: undefined }],
    ['with an unexpected field', { cardToken: 'token' }],
    ['with an unexpected field in the form', { form: { ...progress.form, cvc: '123' } }],
    ['with an incomplete form', { form: { city: 'Bogotá' } }],
    ['with something else in the form', { form: { ...progress.form, city: 5 } }],
    ['with impossible installments', { form: { ...progress.form, installments: '99' } }],
    ['without a product', { productId: '' }],
    ['with an impossible quantity', { quantity: 1.5 }],
    ['with a negative quantity', { quantity: -1 }],
    ['with a wrong order', { orderId: 5 }],
    ['with a payment but no order', { orderId: null }],
    ['without form and order', { form: null, orderId: null, paymentId: null }],
  ])('deletes progress %s', (_case, change) => {
    save({ ...progress, savedAt: Date.now(), ...change })

    expect(readProgress()).toBeNull()
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull()
  })

  it.each(['{broken', 'null', '[]', '"text"'])('deletes the damaged text %s', (text) => {
    localStorage.setItem(PROGRESS_KEY, text)

    expect(readProgress()).toBeNull()
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull()
  })

  it('does not fail when the browser blocks the storage', () => {
    const block = () => {
      throw new DOMException('Blocked', 'SecurityError')
    }
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(block)
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(block)
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(block)

    expect(() => writeProgress(progress)).not.toThrow()
    expect(readProgress()).toBeNull()
  })
})
