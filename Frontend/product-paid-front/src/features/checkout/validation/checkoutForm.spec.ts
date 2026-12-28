import { emptyCardForm, emptyDeliveryForm, validateCheckoutForm } from './checkoutForm.ts'

const emptyCheckoutForm = { ...emptyCardForm, ...emptyDeliveryForm }

describe('validateCheckoutForm', () => {
  it('asks for every required field, starting with the first one on screen', () => {
    expect(Object.keys(validateCheckoutForm(emptyCheckoutForm))).toEqual([
      'cardHolder',
      'cardNumber',
      'expiry',
      'cvc',
      'fullName',
      'email',
      'phone',
      'address',
      'city',
      'department',
    ])
  })

  it.each([
    ['cardHolder', '4242'],
    ['email', 'ana@example'],
    ['phone', '12345'],
    ['phone', '300 abc 4567'],
    ['country', '  '],
    ['postalCode', '1'],
    ['cvc', '1234'],
    ['installments', '37'],
  ] as const)('rejects %s with the value %p', (field, value) => {
    expect(validateCheckoutForm({ ...emptyCheckoutForm, [field]: value })).toHaveProperty(field)
  })

  it.each([
    ['cardHolder', 'María Núñez-O’Neil'],
    ['email', 'ana@example.com'],
    ['phone', '+57 (300) 123-4567'],
    ['postalCode', '110111'],
  ] as const)('accepts %s with the value %p', (field, value) => {
    expect(validateCheckoutForm({ ...emptyCheckoutForm, [field]: value })).not.toHaveProperty(
      field,
    )
  })

  it('explains that a card of another brand is not accepted', () => {
    expect(
      validateCheckoutForm({ ...emptyCheckoutForm, cardNumber: '3782 8224 6310 005' }).cardNumber,
    ).toBe('We only accept Visa and Mastercard')
  })

  it('does not ask for the card again when it already has a token', () => {
    expect(Object.keys(validateCheckoutForm(emptyCheckoutForm, true))[0]).toBe('fullName')
  })
})
