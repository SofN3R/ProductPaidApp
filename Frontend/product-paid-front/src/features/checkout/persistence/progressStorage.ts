import { emptyDeliveryForm } from '../validation/checkoutForm.ts'
import type { DeliveryFormValues } from '../validation/checkoutForm.ts'
import { isValidInstallments } from '../validation/cardRules.ts'

export const PROGRESS_KEY = 'checkout-progress'
export const PROGRESS_LIFETIME_MS = 30 * 60 * 1000

const MAX_TEXT_LENGTH = 500

/** Everything that may be saved. Card data and tokens must never be added here. */
export interface CheckoutProgress {
  productId: string
  quantity: number
  /** Null once the payment is approved: the personal data is not needed anymore. */
  form: DeliveryFormValues | null
  orderId: string | null
  paymentId: string | null
}

const PROGRESS_FIELDS = ['productId', 'quantity', 'form', 'orderId', 'paymentId', 'savedAt']

function hasExactFields(value: unknown, fields: string[]): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const keys = Object.keys(value)
  return keys.length === fields.length && fields.every((field) => keys.includes(field))
}

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= MAX_TEXT_LENGTH
const isId = (value: unknown): value is string => isText(value) && value !== ''
const isOptionalId = (value: unknown): value is string | null => value === null || isId(value)

function isForm(value: unknown): value is DeliveryFormValues {
  return (
    hasExactFields(value, Object.keys(emptyDeliveryForm)) &&
    Object.values(value).every(isText) &&
    isValidInstallments(String(value.installments))
  )
}

/** Anyone can edit the storage, so nothing is trusted until every field is checked. */
function parseProgress(text: string, now: number): CheckoutProgress | null {
  const saved: unknown = JSON.parse(text)
  if (!hasExactFields(saved, PROGRESS_FIELDS)) return null

  const { productId, quantity, form, orderId, paymentId, savedAt } = saved
  const isFresh =
    typeof savedAt === 'number' && savedAt <= now && now - savedAt < PROGRESS_LIFETIME_MS

  if (!isFresh || !isId(productId)) return null
  if (typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity < 1) return null
  if (form !== null && !isForm(form)) return null
  if (!isOptionalId(orderId) || !isOptionalId(paymentId)) return null
  // A payment always belongs to an order, and only a paid order goes without the form.
  if ((paymentId !== null || form === null) && orderId === null) return null

  return { productId, quantity, form, orderId, paymentId }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(PROGRESS_KEY)
  } catch {
    // The browser may block the storage: the checkout works without it.
  }
}

/** Returns the saved progress. Damaged or expired data is deleted. */
export function readProgress(): CheckoutProgress | null {
  try {
    const text = localStorage.getItem(PROGRESS_KEY)
    const progress = text === null ? null : parseProgress(text, Date.now())
    if (!progress) clearProgress()
    return progress
  } catch {
    clearProgress()
    return null
  }
}

export function writeProgress(progress: CheckoutProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...progress, savedAt: Date.now() }))
  } catch {
    // Full or blocked storage: only the recovery after a refresh is lost.
  }
}
