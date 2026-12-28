import { getJson } from '../../../shared/api/httpClient.ts'
import type { TransactionStatus } from '../../transaction/transactionSlice.ts'
import type { Order } from '../checkoutSlice.ts'

export interface OrderDetails extends Order {
  status: 'PENDING' | 'PAID'
  items: { productId: string; quantity: number }[]
  lastPayment: { id: string; status: TransactionStatus } | null
}

export function getOrder(id: string, signal?: AbortSignal): Promise<OrderDetails> {
  return getJson(`/orders/${encodeURIComponent(id)}`, signal)
}
