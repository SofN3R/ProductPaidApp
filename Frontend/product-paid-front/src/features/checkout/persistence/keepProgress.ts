import type { AppStore, RootState } from '../../../app/store.ts'
import { isOrderUpToDate, progressRecovered } from '../checkoutSlice.ts'
import { clearProgress, readProgress, writeProgress } from './progressStorage.ts'
import type { CheckoutProgress } from './progressStorage.ts'

/** Picks field by field what is saved, so new state is never stored by accident. */
export function toProgress({ checkout, transaction }: RootState): CheckoutProgress | null {
  const { step, productId, quantity, form, order } = checkout
  if (step === 'product' || !productId) return null

  // An order with other delivery details is about to be replaced: only a payment ties us to it.
  const keepsOrder = order !== null && (transaction.id !== null || isOrderUpToDate(checkout))

  return {
    productId,
    quantity,
    form:
      transaction.status === 'APPROVED'
        ? null
        : {
            installments: form.installments,
            fullName: form.fullName,
            email: form.email,
            phone: form.phone,
            country: form.country,
            department: form.department,
            city: form.city,
            locality: form.locality,
            address: form.address,
            unitDetails: form.unitDetails,
            postalCode: form.postalCode,
          },
    orderId: keepsOrder ? order.id : null,
    paymentId: transaction.id,
  }
}

/** Recovers the checkout after a refresh and saves its progress from then on. */
export function keepProgress(store: AppStore): () => void {
  const saved = readProgress()
  let current = JSON.stringify(saved)
  if (saved) store.dispatch(progressRecovered(saved))

  return store.subscribe(() => {
    const state = store.getState()
    // Until the backend answers, what is saved is still the best copy.
    if (state.checkout.step === 'recovering') return

    const progress = toProgress(state)
    const next = JSON.stringify(progress)
    if (next === current) return

    current = next
    if (progress) writeProgress(progress)
    else clearProgress()
  })
}
