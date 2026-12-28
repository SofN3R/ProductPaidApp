import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks.ts'
import { ApiError } from '../../../shared/api/httpClient.ts'
import { formatCop } from '../../../shared/format/formatCop.ts'
import { fetchProducts, selectProductById } from '../../products/productsSlice.ts'
import { createPayment, getAcceptanceContracts } from '../../transaction/api/payments.ts'
import type { AcceptanceContracts } from '../../transaction/api/payments.ts'
import { transactionCreated } from '../../transaction/transactionSlice.ts'
import {
  checkoutInterrupted,
  detailsReopened,
  selectCheckoutCard,
  selectCheckoutDelivery,
  selectCheckoutOrder,
  selectCheckoutProductId,
  selectCheckoutQuantity,
} from '../checkoutSlice.ts'
import type { CheckoutNotice } from '../checkoutSlice.ts'
import AcceptanceFields from './AcceptanceFields.tsx'
import type { Acceptance } from './AcceptanceFields.tsx'
import CardSummary from './CardSummary.tsx'
import sharedStyles from './CheckoutModal.module.css'
import styles from './OrderSummary.module.css'

const NOTHING_ACCEPTED: Acceptance = { terms: false, personalData: false }

const NOTICE_BY_CODE: Partial<Record<string, CheckoutNotice>> = {
  INVALID_PAYMENT_REQUEST: 'detailsRejected',
  PAYMENT_REJECTED: 'paymentRejected',
  ORDER_NOT_FOUND: 'orderNotFound',
  ORDER_ALREADY_PAID: 'orderAlreadyPaid',
  STOCK_UNAVAILABLE: 'productUnavailable',
}

interface OrderSummaryProps {
  isPaying: boolean
  onPayingChange: (isPaying: boolean) => void
}

function OrderSummary({ isPaying, onPayingChange }: OrderSummaryProps) {
  const dispatch = useAppDispatch()
  const order = useAppSelector(selectCheckoutOrder)
  const card = useAppSelector(selectCheckoutCard)
  const delivery = useAppSelector(selectCheckoutDelivery)
  const quantity = useAppSelector(selectCheckoutQuantity)
  const productId = useAppSelector(selectCheckoutProductId)
  const product = useAppSelector((state) => selectProductById(state, productId))

  const [contracts, setContracts] = useState<AcceptanceContracts | null>(null)
  const [contractsFailed, setContractsFailed] = useState(false)
  const [contractsRequest, setContractsRequest] = useState(1)
  const [accepted, setAccepted] = useState(NOTHING_ACCEPTED)
  const [isUnconfirmed, setIsUnconfirmed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    getAcceptanceContracts(controller.signal).then(
      (response) => {
        if (!controller.signal.aborted) setContracts(response)
      },
      () => {
        if (!controller.signal.aborted) setContractsFailed(true)
      },
    )

    return () => controller.abort()
  }, [contractsRequest])

  if (!order || !card || !delivery) return null

  // Each contract token works for a single attempt, so every new one starts from zero.
  const renewContracts = () => {
    setContracts(null)
    setContractsFailed(false)
    setAccepted(NOTHING_ACCEPTED)
    setContractsRequest((current) => current + 1)
  }

  const handlePaymentError = (error: unknown) => {
    const code = error instanceof ApiError ? error.code : null

    if (error instanceof ApiError && code === 'PAYMENT_IN_PROGRESS') {
      dispatch(transactionCreated({ id: String(error.details.paymentId) }))
      return
    }

    const notice = code && NOTICE_BY_CODE[code]
    if (notice) {
      dispatch(checkoutInterrupted(notice))
      if (notice === 'orderAlreadyPaid' || notice === 'productUnavailable') {
        void dispatch(fetchProducts())
      }
      return
    }

    // The charge may exist even without an answer. Paying the same order again is safe:
    // the backend answers with the payment that is already in progress.
    setIsUnconfirmed(true)
    renewContracts()
  }

  const pay = async (currentContracts: AcceptanceContracts) => {
    onPayingChange(true)
    try {
      const payment = await createPayment(order.id, {
        cardToken: card.token,
        installments: card.installments,
        acceptanceToken: currentContracts.termsAndConditions.token,
        personalDataAuthToken: currentContracts.personalDataAuthorization.token,
      })
      dispatch(transactionCreated({ id: payment.id }))
    } catch (error) {
      handlePaymentError(error)
    }
    onPayingChange(false)
  }

  const canPay = contracts !== null && accepted.terms && accepted.personalData && !isPaying

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (contracts && canPay) void pay(contracts)
  }

  return (
    <form className={sharedStyles.form} onSubmit={handleSubmit}>
      <div className={sharedStyles.content}>
        <section className={styles.block}>
          <div className={styles.heading}>
            <h3>Your details</h3>
            {/* Changing the delivery creates another order: not while this one may be paid. */}
            {!isUnconfirmed && (
              <button
                type="button"
                className={sharedStyles.textButton}
                disabled={isPaying}
                onClick={() => dispatch(detailsReopened())}
              >
                Edit
              </button>
            )}
          </div>
          <p>
            <strong>{delivery.customerFullName}</strong>
            <br />
            {[delivery.address, delivery.unitDetails].filter(Boolean).join(', ')}
            <br />
            {[delivery.city, delivery.department, delivery.country].filter(Boolean).join(', ')}
          </p>
          <div className={sharedStyles.savedCard}>
            <CardSummary card={card} />
          </div>
        </section>

        <section className={styles.block}>
          <h3>Payment details</h3>
          <dl className={styles.amounts}>
            <div>
              <dt>{product ? `${quantity} × ${product.name}` : 'Products'}</dt>
              <dd>{formatCop(order.itemsSubtotalCop)}</dd>
            </div>
            <div>
              <dt>Base fee</dt>
              <dd>{formatCop(order.baseFeeCop)}</dd>
            </div>
            <div>
              <dt>Delivery fee</dt>
              <dd>{formatCop(order.deliveryFeeCop)}</dd>
            </div>
            <div className={styles.total}>
              <dt>Total</dt>
              <dd>{formatCop(order.totalAmountCop)}</dd>
            </div>
          </dl>
        </section>

        <AcceptanceFields
          contracts={contracts}
          hasFailed={contractsFailed}
          accepted={accepted}
          disabled={isPaying}
          onChange={setAccepted}
          onRetry={renewContracts}
        />
      </div>

      <footer className={sharedStyles.footer}>
        {isUnconfirmed && !isPaying && (
          <p className={sharedStyles.error} role="alert">
            We couldn’t confirm your payment. Accept the terms and try again: this order can’t
            be charged twice.
          </p>
        )}
        <button
          type="submit"
          className={`${sharedStyles.submit} ${styles.pay}`}
          disabled={!canPay}
        >
          {isPaying ? 'Processing…' : `Pay ${formatCop(order.totalAmountCop)}`}
        </button>
      </footer>
    </form>
  )
}

export default OrderSummary
