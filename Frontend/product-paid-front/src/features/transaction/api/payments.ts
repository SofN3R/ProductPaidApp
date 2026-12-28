import { getJson, postJson } from '../../../shared/api/httpClient.ts'
import type { TransactionStatus } from '../transactionSlice.ts'

export interface Payment {
  id: string
  orderId: string
  transactionNumber: string
  status: TransactionStatus
  amountCop: number
  installments: number
  cardBrand: string | null
  cardLastDigits: string | null
  statusMessage: string | null
  createdAt: string
  approvedAt: string | null
}

export interface PaymentRequest {
  cardToken: string
  installments: number
  acceptanceToken: string
  personalDataAuthToken: string
}

export interface Contract {
  token: string
  permalink: string
}

export interface AcceptanceContracts {
  termsAndConditions: Contract
  personalDataAuthorization: Contract
}

export function getAcceptanceContracts(signal?: AbortSignal): Promise<AcceptanceContracts> {
  return getJson('/payments/acceptance-contracts', signal)
}

export function createPayment(orderId: string, request: PaymentRequest): Promise<Payment> {
  return postJson(`/orders/${encodeURIComponent(orderId)}/payments`, request)
}

export function getPayment(id: string, signal?: AbortSignal): Promise<Payment> {
  return getJson(`/payments/${encodeURIComponent(id)}`, signal)
}
