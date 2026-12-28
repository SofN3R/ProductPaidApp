import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

export type TransactionStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'DECLINED'
  | 'VOIDED'
  | 'ERROR'

export interface TransactionState {
  id: string | null
  reference: string | null
  status: TransactionStatus | null
  error: string | null
}

const initialState: TransactionState = {
  id: null,
  reference: null,
  status: null,
  error: null,
}

const transactionSlice = createSlice({
  name: 'transaction',
  initialState,
  reducers: {
    transactionCreated: (_state, action: PayloadAction<{ id: string }>) => ({
      id: action.payload.id,
      reference: null,
      status: 'PENDING' as const,
      error: null,
    }),
    transactionStatusUpdated: (
      state,
      action: PayloadAction<{
        id: string
        status: TransactionStatus
        error?: string | null
        reference?: string
      }>,
    ) => {
      // A late response from a previous transaction must not affect the current one.
      if (state.id !== action.payload.id) return

      state.status = action.payload.status
      state.error = action.payload.error ?? null
      state.reference = action.payload.reference ?? state.reference
    },
    transactionRetried: () => initialState,
    transactionReset: () => initialState,
  },
  selectors: {
    selectTransactionId: (state) => state.id,
    selectTransactionReference: (state) => state.reference,
    selectTransactionStatus: (state) => state.status,
    selectTransactionError: (state) => state.error,
  },
})

export const {
  transactionCreated,
  transactionStatusUpdated,
  transactionRetried,
  transactionReset,
} = transactionSlice.actions

export const {
  selectTransactionId,
  selectTransactionReference,
  selectTransactionStatus,
  selectTransactionError,
} = transactionSlice.selectors

export default transactionSlice.reducer
