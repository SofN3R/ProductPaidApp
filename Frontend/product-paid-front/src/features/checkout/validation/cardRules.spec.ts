import {
  detectCardBrand,
  formatCardNumber,
  formatCvc,
  formatExpiry,
  isValidCardNumber,
  isValidCvc,
  isValidExpiry,
  isValidInstallments,
} from './cardRules.ts'

describe('card rules', () => {
  it.each([
    ['4', 'visa'],
    ['51', 'mastercard'],
    ['55', 'mastercard'],
    ['2221', 'mastercard'],
    ['2720', 'mastercard'],
    ['2220', null],
    ['2721', null],
    ['56', null],
    ['', null],
  ])('detects the brand of %p as %p', (number, brand) => {
    expect(detectCardBrand(number)).toBe(brand)
  })

  it.each([
    ['4242 4242 4242 4242', true],
    ['5555 5555 5555 4444', true],
    ['2223 0031 2200 3222', true],
    ['3782 822463 10005', false],
    ['6011 1111 1111 1117', false],
    ['4242 4242 4242 4241', false],
    ['4242 4242 4242', false],
    ['0000 0000 0000 0000', false],
    ['', false],
  ])('checks the number %p: %p', (number, isValid) => {
    expect(isValidCardNumber(number)).toBe(isValid)
  })

  it.each([
    ['06/27', true],
    ['05/27', false],
    ['01/28', true],
    ['06/47', true],
    ['07/47', false],
    ['13/28', false],
    ['00/28', false],
    ['06/2', false],
  ])('checks the expiry %p in June 2027: %p', (expiry, isValid) => {
    expect(isValidExpiry(expiry, new Date(2027, 5, 30))).toBe(isValid)
  })

  it('requires exactly three CVC digits', () => {
    expect(isValidCvc('123')).toBe(true)
    expect(isValidCvc('1234')).toBe(false)
    expect(isValidCvc('12')).toBe(false)
  })

  it.each([
    ['1', true],
    ['36', true],
    ['0', false],
    ['37', false],
    ['1.5', false],
    ['', false],
  ])('checks %p installments: %p', (installments, isValid) => {
    expect(isValidInstallments(installments)).toBe(isValid)
  })

  it('formats what the customer types or pastes', () => {
    expect(formatCardNumber('4242-4242x42424242999')).toBe('4242 4242 4242 4242')
    expect(formatExpiry('12')).toBe('12')
    expect(formatExpiry('1228')).toBe('12/28')
    expect(formatExpiry('5/28')).toBe('05/28')
    expect(formatExpiry('05/2028')).toBe('05/28')
    expect(formatCvc('12a345')).toBe('123')
  })
})
