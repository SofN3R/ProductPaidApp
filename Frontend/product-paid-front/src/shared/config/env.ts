export interface Env {
  apiBaseUrl: string
  paymentGatewayUrl: string
  paymentGatewayPublicKey: string
}

export const env: Env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
  paymentGatewayUrl: import.meta.env.VITE_PAYMENT_GATEWAY_URL ?? '',
  paymentGatewayPublicKey: import.meta.env.VITE_PAYMENT_GATEWAY_PUBLIC_KEY ?? '',
}
