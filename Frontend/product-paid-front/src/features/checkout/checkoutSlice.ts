import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { transactionCreated } from '../transaction/transactionSlice.ts'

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

export interface CheckoutState {
  step: CheckoutStep
  productId: string | null
  quantity: number
  customer: Customer | null
  delivery: Delivery | null
  card: TokenizedCard | null
}

const initialState: CheckoutState = {
  step: 'product',
  productId: null,
  quantity: 1,
  customer: null,
  delivery: null,
  card: null,
}

function advanceToSummaryWhenReady(state: CheckoutState) {
  if (state.step === 'details' && state.delivery && state.card) {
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
      state.customer = action.payload.customer
      state.delivery = action.payload.delivery
      advanceToSummaryWhenReady(state)
    },
    cardTokenized: (state, action: PayloadAction<TokenizedCard>) => {
      state.card = action.payload
      advanceToSummaryWhenReady(state)
    },
    checkoutReset: () => initialState,
  },
  extraReducers: (builder) => {
    builder.addCase(transactionCreated, (state) => {
      state.step = 'result'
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
  },
})

export const { checkoutStarted, deliverySubmitted, cardTokenized, checkoutReset } =
  checkoutSlice.actions

export const {
  selectCheckoutStep,
  selectCheckoutProductId,
  selectCheckoutQuantity,
  selectCheckoutCustomer,
  selectCheckoutDelivery,
  selectCheckoutCard,
} = checkoutSlice.selectors

export default checkoutSlice.reducer
