export type CardBrand = 'visa' | 'mastercard'

const MAX_CARD_DIGITS = 19
const MAX_YEARS_AHEAD = 20

function onlyDigits(value: string): string {
  return value.replace(/\D/g, '')
}

export function detectCardBrand(cardNumber: string): CardBrand | null {
  const digits = onlyDigits(cardNumber)
  if (digits.startsWith('4')) return 'visa'
  if (/^5[1-5]/.test(digits)) return 'mastercard'

  const prefix = Number(digits.slice(0, 4))
  return prefix >= 2221 && prefix <= 2720 ? 'mastercard' : null
}

function passesLuhn(digits: string): boolean {
  const sum = [...digits].reverse().reduce((total, char, index) => {
    const digit = Number(char) * (index % 2 === 1 ? 2 : 1)
    return total + (digit > 9 ? digit - 9 : digit)
  }, 0)
  return sum % 10 === 0
}

export function isValidCardNumber(cardNumber: string): boolean {
  const digits = onlyDigits(cardNumber)
  const hasValidLength = detectCardBrand(digits)
    ? digits.length === 16
    : digits.length >= 13 && digits.length <= MAX_CARD_DIGITS
  return hasValidLength && !digits.startsWith('0') && passesLuhn(digits)
}

/** A card works until the last day of its expiry month. */
export function isValidExpiry(expiry: string, now: Date = new Date()): boolean {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry)
  if (!match) return false

  const monthsAhead =
    (2000 + Number(match[2]) - now.getFullYear()) * 12 +
    (Number(match[1]) - 1 - now.getMonth())
  return monthsAhead >= 0 && monthsAhead <= MAX_YEARS_AHEAD * 12
}

export function isValidCvc(cvc: string, brand: CardBrand | null): boolean {
  return brand ? /^\d{3}$/.test(cvc) : /^\d{3,4}$/.test(cvc)
}

export function formatCardNumber(raw: string): string {
  const digits = onlyDigits(raw)
  const maxDigits = detectCardBrand(digits) ? 16 : MAX_CARD_DIGITS
  return digits.slice(0, maxDigits).replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function formatExpiry(raw: string): string {
  // "5/" means May; pasted or autofilled values may use a four-digit year.
  let digits = onlyDigits(raw.replace(/^\s*(\d)\s*\//, '0$1/'))
  if (digits.length === 6) digits = digits.slice(0, 2) + digits.slice(4)
  digits = digits.slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

export function formatCvc(raw: string): string {
  return onlyDigits(raw).slice(0, 4)
}
