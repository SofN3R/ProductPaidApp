import { useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks.ts'
import Modal from '../../../shared/ui/Modal.tsx'
import { fetchProducts } from '../../products/productsSlice.ts'
import PaymentResult from '../../transaction/components/PaymentResult.tsx'
import { transactionReset } from '../../transaction/transactionSlice.ts'
import { checkoutReset, selectCheckoutStep } from '../checkoutSlice.ts'
import CheckoutDetails from './CheckoutDetails.tsx'
import CheckoutRecovery from './CheckoutRecovery.tsx'
import OrderSummary from './OrderSummary.tsx'

const TITLES = {
  product: '',
  recovering: 'Checkout',
  details: 'Checkout',
  summary: 'Order summary',
  result: 'Payment status',
}

/** One dialog for every step, so closing it always returns to the button that opened it. */
function CheckoutModal() {
  const dispatch = useAppDispatch()
  const step = useAppSelector(selectCheckoutStep)
  const [isPaying, setIsPaying] = useState(false)

  const closeCheckout = () => {
    // A payment may have changed the stock.
    if (step === 'result') void dispatch(fetchProducts())
    dispatch(checkoutReset())
    dispatch(transactionReset())
  }

  return (
    <Modal title={TITLES[step]} locked={isPaying} onClose={closeCheckout}>
      {step === 'recovering' && <CheckoutRecovery />}
      {step === 'details' && <CheckoutDetails />}
      {step === 'summary' && <OrderSummary isPaying={isPaying} onPayingChange={setIsPaying} />}
      {step === 'result' && <PaymentResult />}
    </Modal>
  )
}

export default CheckoutModal
