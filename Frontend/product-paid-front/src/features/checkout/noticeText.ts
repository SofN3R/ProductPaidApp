import type { CheckoutNotice } from './checkoutSlice.ts'

export const NOTICE_TEXT: Record<CheckoutNotice, string> = {
  cardNotSaved: 'For your security, we don’t save your card details. Please enter them again.',
  detailsRejected: 'Some of your details weren’t accepted. Review them and try again.',
  paymentRejected:
    'The payment service didn’t accept the payment. Enter your card and accept the terms again.',
  orderNotFound: 'We couldn’t find your order. Continue to create a new one.',
  orderAlreadyPaid: 'This order was already paid, so you haven’t been charged again.',
  productUnavailable:
    'Sorry, the quantity you chose is no longer available. The list shows the current stock.',
}
