import { setupStore } from '../../app/store.ts'
import {
  selectTransactionError,
  selectTransactionId,
  selectTransactionReference,
  selectTransactionStatus,
  transactionCreated,
  transactionReset,
  transactionStatusUpdated,
} from './transactionSlice.ts'

describe('transactionSlice', () => {
  it('starts a created transaction as pending', () => {
    const store = setupStore()
    store.dispatch(transactionCreated({ id: 'transaction-1' }))

    expect(selectTransactionId(store.getState())).toBe('transaction-1')
    expect(selectTransactionStatus(store.getState())).toBe('PENDING')
  })

  it('updates the status and error of the current transaction', () => {
    const store = setupStore()
    store.dispatch(transactionCreated({ id: 'transaction-1' }))
    store.dispatch(
      transactionStatusUpdated({
        id: 'transaction-1',
        status: 'DECLINED',
        error: 'Insufficient funds',
        reference: 'PAY-1',
      }),
    )

    expect(selectTransactionStatus(store.getState())).toBe('DECLINED')
    expect(selectTransactionError(store.getState())).toBe('Insufficient funds')
    expect(selectTransactionReference(store.getState())).toBe('PAY-1')

    store.dispatch(
      transactionStatusUpdated({ id: 'transaction-1', status: 'APPROVED' }),
    )
    expect(selectTransactionError(store.getState())).toBeNull()
  })

  it('ignores updates that belong to another transaction', () => {
    const store = setupStore()
    store.dispatch(transactionCreated({ id: 'transaction-2' }))
    store.dispatch(
      transactionStatusUpdated({ id: 'transaction-1', status: 'DECLINED' }),
    )

    expect(selectTransactionStatus(store.getState())).toBe('PENDING')
  })

  it('returns to the initial state on reset', () => {
    const store = setupStore()
    store.dispatch(transactionCreated({ id: 'transaction-1' }))
    store.dispatch(transactionReset())

    expect(store.getState().transaction).toEqual(
      setupStore().getState().transaction,
    )
  })
})
