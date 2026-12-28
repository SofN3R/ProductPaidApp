import { useEffect, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks.ts'
import { ApiError } from '../../../shared/api/httpClient.ts'
import styles from '../../transaction/components/PaymentResult.module.css'
import { transactionCreated } from '../../transaction/transactionSlice.ts'
import { getOrder } from '../api/getOrder.ts'
import type { OrderDetails } from '../api/getOrder.ts'
import { checkoutReset, orderRecovered, selectCheckoutRecovery } from '../checkoutSlice.ts'

/** A failed payment is only shown again if the customer was still looking at it. */
function findPaymentToShow({ lastPayment }: OrderDetails, seenId: string | null): string | null {
  if (!lastPayment) return null
  const isActive = lastPayment.status === 'PENDING' || lastPayment.status === 'APPROVED'
  return isActive || lastPayment.id === seenId ? lastPayment.id : null
}

/** After a refresh, asks the backend what happened with the order before showing a step. */
function CheckoutRecovery() {
  const dispatch = useAppDispatch()
  const recovery = useAppSelector(selectCheckoutRecovery)
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    if (!recovery || hasFailed) return
    const controller = new AbortController()

    getOrder(recovery.orderId, controller.signal).then(
      (order) => {
        if (controller.signal.aborted) return
        dispatch(orderRecovered(order))
        const paymentId = findPaymentToShow(order, recovery.paymentId)
        if (paymentId) dispatch(transactionCreated({ id: paymentId }))
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        const isUnknownOrder =
          error instanceof ApiError && (error.status === 400 || error.status === 404)
        // With any other error there may be a payment, so the progress is kept.
        if (isUnknownOrder) dispatch(checkoutReset())
        else setHasFailed(true)
      },
    )

    return () => controller.abort()
  }, [dispatch, recovery, hasFailed])

  return (
    <div className={styles.result}>
      {!hasFailed && <span className={styles.spinner} aria-hidden="true" />}
      <div className={styles.text} role="status">
        <h3>{hasFailed ? 'We couldn’t load your order' : 'Loading your order…'}</h3>
        <p>
          {hasFailed
            ? 'Your progress is saved. Check your connection and try again.'
            : 'We’re taking you back to where you were.'}
        </p>
      </div>
      {hasFailed && (
        <button type="button" className={styles.primary} onClick={() => setHasFailed(false)}>
          Try again
        </button>
      )}
    </div>
  )
}

export default CheckoutRecovery
