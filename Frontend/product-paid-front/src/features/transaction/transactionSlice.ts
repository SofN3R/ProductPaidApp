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
  status: TransactionStatus | null
  error: string | null
}

const initialState: TransactionState = {
  id: null,
  status: null,
  error: null,
}

const transactionSlice = createSlice({
  name: 'transaction',
  initialState,
  reducers: {
    transactionCreated: (_state, action: PayloadAction<{ id: string }>) => ({
      id: action.payload.id,
      status: 'PENDING' as const,
      error: null,
    }),
    transactionStatusUpdated: (
      state,
      action: PayloadAction<{
        id: string
        status: TransactionStatus
        error?: string
      }>,
    ) => {
      // A late response from a previous transaction must not affect the current one.
      if (state.id !== action.payload.id) return

      state.status = action.payload.status
      state.error = action.payload.error ?? null
    },
    transactionReset: () => initialState,
  },
  selectors: {
    selectTransactionId: (state) => state.id,
    selectTransactionStatus: (state) => state.status,
    selectTransactionError: (state) => state.error,
  },
})

export const { transactionCreated, transactionStatusUpdated, transactionReset } =
  transactionSlice.actions

export const {
  selectTransactionId,
  selectTransactionStatus,
  selectTransactionError,
} = transactionSlice.selectors

export default transactionSlice.reducer
