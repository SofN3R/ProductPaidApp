import type { Customer, Delivery } from '../checkoutSlice.ts'
import { detectCardBrand, isValidCardNumber, isValidCvc, isValidExpiry } from './cardRules.ts'

export interface CheckoutFormValues {
  cardHolder: string
  cardNumber: string
  expiry: string
  cvc: string
  installments: string
  fullName: string
  email: string
  phone: string
  country: string
  department: string
  city: string
  locality: string
  address: string
  unitDetails: string
  postalCode: string
}

export type CheckoutField = keyof CheckoutFormValues
export type CheckoutFormErrors = Partial<Record<CheckoutField, string>>

export const emptyCheckoutForm: CheckoutFormValues = {
  cardHolder: '',
  cardNumber: '',
  expiry: '',
  cvc: '',
  installments: '1',
  fullName: '',
  email: '',
  phone: '',
  country: 'Colombia',
  department: '',
  city: '',
  locality: '',
  address: '',
  unitDetails: '',
  postalCode: '',
}

function normalizePhone(phone: string): string {
  return phone.replace(/[\s().-]/g, '')
}

/** Errors follow the visual order of the fields, so the first one can be focused. */
export function validateCheckoutForm(values: CheckoutFormValues): CheckoutFormErrors {
  const errors: CheckoutFormErrors = {}
  const check = (field: CheckoutField, isValid: boolean, message: string) => {
    if (!isValid) errors[field] = message
  }
  const isFilled = (field: CheckoutField) => values[field].trim() !== ''

  check(
    'cardHolder',
    /^[\p{L}\p{M}'’. -]{5,}$/u.test(values.cardHolder.trim()),
    'Enter the name as it appears on the card',
  )
  check('cardNumber', isValidCardNumber(values.cardNumber), 'Enter a valid card number')
  check('expiry', isValidExpiry(values.expiry), 'Enter a valid date (MM/YY)')
  check(
    'cvc',
    isValidCvc(values.cvc, detectCardBrand(values.cardNumber)),
    'Enter a valid CVC',
  )

  check('fullName', values.fullName.trim().length >= 3, 'Enter the full name')
  check(
    'email',
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim()),
    'Enter a valid email',
  )
  check('phone', /^\+?\d{7,15}$/.test(normalizePhone(values.phone)), 'Enter a valid phone')
  check('address', values.address.trim().length >= 5, 'Enter the full address')
  check('country', isFilled('country'), 'Enter the country')
  check('city', isFilled('city'), 'Enter the city')
  check('department', isFilled('department'), 'Enter the department')
  check(
    'postalCode',
    !isFilled('postalCode') || /^[a-z\d][a-z\d -]{2,9}$/i.test(values.postalCode.trim()),
    'Enter a valid postal code',
  )

  return errors
}

/** Leaves the card fields out on purpose: they must never reach the store. */
export function toDeliveryDetails(values: CheckoutFormValues): {
  customer: Customer
  delivery: Delivery
} {
  const phone = normalizePhone(values.phone)

  return {
    customer: { email: values.email.trim(), phoneNumber: phone },
    delivery: {
      country: values.country.trim(),
      city: values.city.trim(),
      department: values.department.trim(),
      locality: values.locality.trim(),
      address: values.address.trim(),
      postalCode: values.postalCode.trim(),
      unitDetails: values.unitDetails.trim(),
      customerFullName: values.fullName.trim(),
      customerPhone: phone,
    },
  }
}
