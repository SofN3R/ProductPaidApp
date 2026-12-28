import { useEffect, useState } from 'react'
import type { MouseEvent } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks.ts'
import { formatCop } from '../../../shared/format/formatCop.ts'
import { selectCheckoutDelivery, selectCheckoutOrder } from '../../checkout/checkoutSlice.ts'
import { pollPayment } from '../api/pollPayment.ts'
import {
  selectTransactionError,
  selectTransactionId,
  selectTransactionReference,
  selectTransactionStatus,
  transactionRetried,
  transactionStatusUpdated,
} from '../transactionSlice.ts'
import styles from './PaymentResult.module.css'

const FAILURE_TITLES = {
  DECLINED: 'Payment declined',
  VOIDED: 'Payment voided',
  ERROR: 'Payment failed',
}

// The native close gives the focus back to the page.
function closeDialog(event: MouseEvent<HTMLButtonElement>) {
  event.currentTarget.closest('dialog')?.close()
}

function PaymentResult() {
  const dispatch = useAppDispatch()
  const id = useAppSelector(selectTransactionId)
  const status = useAppSelector(selectTransactionStatus)
  const error = useAppSelector(selectTransactionError)
  const reference = useAppSelector(selectTransactionReference)
  const order = useAppSelector(selectCheckoutOrder)
  const delivery = useAppSelector(selectCheckoutDelivery)
  const [isChecking, setIsChecking] = useState(true)

  useEffect(() => {
    if (!id || !isChecking) return
    const controller = new AbortController()

    void pollPayment(id, controller.signal).then((payment) => {
      if (controller.signal.aborted) return
      if (payment) {
        dispatch(
          transactionStatusUpdated({
            id: payment.id,
            status: payment.status,
            error: payment.statusMessage,
            reference: payment.transactionNumber,
          }),
        )
      }
      setIsChecking(false)
    })

    return () => controller.abort()
  }, [dispatch, id, isChecking])

  if (!status) return null

  if (status === 'PENDING') {
    return (
      <div className={styles.result}>
        {isChecking && <span className={styles.spinner} aria-hidden="true" />}
        <div className={styles.text} role="status">
          <h3>{isChecking ? 'Processing your payment…' : 'We’re confirming your payment'}</h3>
          <p>
            {isChecking
              ? 'This can take a few seconds. Please don’t close this window.'
              : 'It’s taking longer than usual. You don’t need to pay again.'}
          </p>
        </div>
        {!isChecking && (
          <button type="button" className={styles.primary} onClick={() => setIsChecking(true)}>
            Check again
          </button>
        )}
      </div>
    )
  }

  const isApproved = status === 'APPROVED'

  return (
    <div className={styles.result}>
      <svg
        className={isApproved ? styles.success : styles.failure}
        viewBox="0 0 24 24"
        width={72}
        height={72}
        aria-hidden="true"
      >
        <path
          d={isApproved ? 'M4 13l5 5L20 7' : 'M6 6l12 12M18 6L6 18'}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className={styles.text} role="status">
        <h3>{isApproved ? 'Payment successful' : FAILURE_TITLES[status]}</h3>
        {isApproved ? (
          <p>
            Thank you for your purchase!
            {delivery && ` We’ll deliver it to ${delivery.address}, ${delivery.city}.`}
          </p>
        ) : (
          <p>{error || 'Your payment wasn’t completed. You can try again with another card.'}</p>
        )}
      </div>

      <dl className={styles.details}>
        {order && (
          <div>
            <dt>{isApproved ? 'Total paid' : 'Order total'}</dt>
            <dd>{formatCop(order.totalAmountCop)}</dd>
          </div>
        )}
        {reference && (
          <div>
            <dt>Reference</dt>
            <dd>{reference}</dd>
          </div>
        )}
      </dl>

      {!isApproved && (
        <button
          type="button"
          className={styles.primary}
          onClick={() => dispatch(transactionRetried())}
        >
          Try again
        </button>
      )}
      <button
        type="button"
        className={isApproved ? styles.primary : styles.secondary}
        onClick={closeDialog}
      >
        Back to the store
      </button>
    </div>
  )
}

export default PaymentResult
