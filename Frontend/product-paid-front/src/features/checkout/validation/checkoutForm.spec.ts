import { emptyCheckoutForm, validateCheckoutForm } from './checkoutForm.ts'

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
})
