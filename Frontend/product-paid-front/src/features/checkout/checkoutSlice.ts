import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { transactionCreated, transactionRetried } from '../transaction/transactionSlice.ts'
import type { OrderDetails } from './api/getOrder.ts'
import type { CheckoutProgress } from './persistence/progressStorage.ts'
import { emptyDeliveryForm, toDeliveryDetails } from './validation/checkoutForm.ts'
import type { DeliveryFormValues } from './validation/checkoutForm.ts'

export type CheckoutStep = 'product' | 'recovering' | 'details' | 'summary' | 'result'

export interface Customer {
  email: string
  phoneNumber: string
}

export interface Delivery {
  country: string
  city: string
  department: string
  locality: string
  address: string
  postalCode: string
  unitDetails: string
  customerFullName: string
  customerPhone: string
}

// Only tokenized data is allowed here: never the full number, CVC or expiry date.
export interface TokenizedCard {
  token: string
  brand: string
  lastFour: string
  installments: number
}

// The amounts always come from the backend: they are shown, never calculated here.
export interface Order {
  id: string
  itemsSubtotalCop: number
  baseFeeCop: number
  deliveryFeeCop: number
  totalAmountCop: number
}

/** Why the checkout sent the customer back to a previous screen. */
export type CheckoutNotice =
  | 'cardNotSaved'
  | 'detailsRejected'
  | 'paymentRejected'
  | 'orderNotFound'
  | 'orderAlreadyPaid'
  | 'productUnavailable'

/** What a refresh left pending until the backend tells the state of the order. */
export interface CheckoutRecovery {
  orderId: string
  paymentId: string | null
}

export interface CheckoutState {
  step: CheckoutStep
  productId: string | null
  quantity: number
  /** What the customer is typing. Customer and delivery are what was submitted. */
  form: DeliveryFormValues
  customer: Customer | null
  delivery: Delivery | null
  card: TokenizedCard | null
  order: Order | null
  notice: CheckoutNotice | null
  recovery: CheckoutRecovery | null
}

const initialState: CheckoutState = {
  step: 'product',
  productId: null,
  quantity: 1,
  form: emptyDeliveryForm,
  customer: null,
  delivery: null,
  card: null,
  order: null,
  notice: null,
  recovery: null,
}

function hasSameValues<T extends object>(previous: T | null, next: T): boolean {
  if (!previous) return false
  return (Object.keys(next) as (keyof T)[]).every((key) => previous[key] === next[key])
}

/** An order keeps the delivery it was created with, so a change needs a new one. */
export function isOrderUpToDate({ form, customer, delivery }: CheckoutState): boolean {
  const current = toDeliveryDetails(form)
  return hasSameValues(customer, current.customer) && hasSameValues(delivery, current.delivery)
}

function advanceToSummaryWhenReady(state: CheckoutState) {
  if (state.step === 'details' && state.delivery && state.card && state.order) {
    state.step = 'summary'
  }
}

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState,
  reducers: {
    checkoutStarted: (
      _state,
      action: PayloadAction<{ productId: string; quantity: number }>,
    ) => ({
      ...initialState,
      step: 'details' as const,
      productId: action.payload.productId,
      quantity: action.payload.quantity,
    }),
    progressRecovered: (_state, action: PayloadAction<CheckoutProgress>) => {
      const { productId, quantity, form, orderId, paymentId } = action.payload
      return {
        ...initialState,
        step: orderId ? ('recovering' as const) : ('details' as const),
        productId,
        quantity,
        form: form ?? emptyDeliveryForm,
        // The saved form is the one the order was created with.
        ...(orderId && form && toDeliveryDetails(form)),
        notice: 'cardNotSaved' as const,
        recovery: orderId ? { orderId, paymentId } : null,
      }
    },
    orderRecovered: (state, action: PayloadAction<OrderDetails>) => {
      const { id, items, itemsSubtotalCop, baseFeeCop, deliveryFeeCop, totalAmountCop } =
        action.payload
      state.step = 'details'
      state.productId = items[0].productId
      state.quantity = items[0].quantity
      state.order = { id, itemsSubtotalCop, baseFeeCop, deliveryFeeCop, totalAmountCop }
      state.recovery = null
    },
    formEdited: (state, action: PayloadAction<Partial<DeliveryFormValues>>) => {
      Object.assign(state.form, action.payload)
    },
    deliverySubmitted: (state) => {
      const { customer, delivery } = toDeliveryDetails(state.form)
      if (!isOrderUpToDate(state)) state.order = null

      state.customer = customer
      state.delivery = delivery
      state.notice = null
      advanceToSummaryWhenReady(state)
    },
    cardTokenized: (state, action: PayloadAction<TokenizedCard>) => {
      state.card = action.payload
      advanceToSummaryWhenReady(state)
    },
    cardDiscarded: (state) => {
      state.card = null
    },
    orderCreated: (state, action: PayloadAction<Order>) => {
      state.order = action.payload
      advanceToSummaryWhenReady(state)
    },
    detailsReopened: (state) => {
      state.step = 'details'
    },
    checkoutInterrupted: (state, action: PayloadAction<CheckoutNotice>) => {
      const notice = action.payload

      switch (notice) {
        case 'detailsRejected':
        case 'paymentRejected':
          return { ...state, step: 'details', card: null, notice }
        case 'orderNotFound':
          return { ...state, step: 'details', order: null, notice }
        default:
          return { ...initialState, notice }
      }
    },
    noticeDismissed: (state) => {
      state.notice = null
    },
    checkoutReset: () => initialState,
  },
  extraReducers: (builder) => {
    builder.addCase(transactionCreated, (state) => {
      state.step = 'result'
      state.card = null
      state.notice = null
    })
    // The order and the delivery stay; only the card has to be entered again.
    builder.addCase(transactionRetried, (state) => {
      state.step = 'details'
      state.card = null
    })
  },
  selectors: {
    selectCheckoutStep: (state) => state.step,
    selectCheckoutProductId: (state) => state.productId,
    selectCheckoutQuantity: (state) => state.quantity,
    selectCheckoutForm: (state) => state.form,
    selectCheckoutDelivery: (state) => state.delivery,
    selectCheckoutCard: (state) => state.card,
    selectCheckoutOrder: (state) => state.order,
    selectCheckoutNotice: (state) => state.notice,
    selectCheckoutRecovery: (state) => state.recovery,
  },
})

export const {
  checkoutStarted,
  progressRecovered,
  orderRecovered,
  formEdited,
  deliverySubmitted,
  cardTokenized,
  cardDiscarded,
  orderCreated,
  detailsReopened,
  checkoutInterrupted,
  noticeDismissed,
  checkoutReset,
} = checkoutSlice.actions

export const {
  selectCheckoutStep,
  selectCheckoutProductId,
  selectCheckoutQuantity,
  selectCheckoutForm,
  selectCheckoutDelivery,
  selectCheckoutCard,
  selectCheckoutOrder,
  selectCheckoutNotice,
  selectCheckoutRecovery,
} = checkoutSlice.selectors

export default checkoutSlice.reducer
