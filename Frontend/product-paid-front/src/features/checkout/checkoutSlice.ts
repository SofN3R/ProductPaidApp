import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { transactionCreated, transactionRetried } from '../transaction/transactionSlice.ts'

export type CheckoutStep = 'product' | 'details' | 'summary' | 'result'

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
  | 'detailsRejected'
  | 'paymentRejected'
  | 'orderNotFound'
  | 'orderAlreadyPaid'
  | 'productUnavailable'

export interface CheckoutState {
  step: CheckoutStep
  productId: string | null
  quantity: number
  customer: Customer | null
  delivery: Delivery | null
  card: TokenizedCard | null
  order: Order | null
  notice: CheckoutNotice | null
}

const initialState: CheckoutState = {
  step: 'product',
  productId: null,
  quantity: 1,
  customer: null,
  delivery: null,
  card: null,
  order: null,
  notice: null,
}

function hasSameValues<T extends object>(previous: T | null, next: T): boolean {
  if (!previous) return false
  return (Object.keys(next) as (keyof T)[]).every((key) => previous[key] === next[key])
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
    deliverySubmitted: (
      state,
      action: PayloadAction<{ customer: Customer; delivery: Delivery }>,
    ) => {
      const { customer, delivery } = action.payload
      const isSameOrder =
        hasSameValues(state.customer, customer) && hasSameValues(state.delivery, delivery)
      // An order keeps the delivery it was created with, so a change needs a new one.
      if (!isSameOrder) state.order = null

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
    selectCheckoutCustomer: (state) => state.customer,
    selectCheckoutDelivery: (state) => state.delivery,
    selectCheckoutCard: (state) => state.card,
    selectCheckoutOrder: (state) => state.order,
    selectCheckoutNotice: (state) => state.notice,
  },
})

export const {
  checkoutStarted,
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
  selectCheckoutCustomer,
  selectCheckoutDelivery,
  selectCheckoutCard,
  selectCheckoutOrder,
  selectCheckoutNotice,
} = checkoutSlice.selectors

export default checkoutSlice.reducer
