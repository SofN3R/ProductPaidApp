import { getJson } from '../../../shared/api/httpClient.ts'
import { env } from '../../../shared/config/env.ts'
import type { TokenizedCard } from '../checkoutSlice.ts'

export interface CardDetails {
  number: string
  cvc: string
  /** MM/YY */
  expiry: string
  holder: string
}

export type TokenizationFailure = 'rejected' | 'unavailable'

export class CardTokenizationError extends Error {
  readonly reason: TokenizationFailure

  constructor(reason: TokenizationFailure) {
    super(`The card could not be tokenized: ${reason}`)
    this.name = 'CardTokenizationError'
    this.reason = reason
  }
}

interface TokenResponse {
  data: { id: string; brand: string; last_four: string }
}

async function encryptCard(card: CardDetails, publicKeyPem: string): Promise<string> {
  // Loaded only when someone pays, so the product page stays light.
  const { EncryptJWT, importSPKI } = await import('jose')
  const [expMonth, expYear] = card.expiry.split('/')

  return new EncryptJWT({
    number: card.number.replace(/\D/g, ''),
    cvc: card.cvc,
    exp_month: expMonth,
    exp_year: expYear,
    card_holder: card.holder.trim(),
  })
    .setProtectedHeader({ alg: 'RSA-OAEP-256', enc: 'A256GCM' })
    .encrypt(await importSPKI(publicKeyPem, 'RSA-OAEP-256'))
}

async function requestToken(card: CardDetails, signal?: AbortSignal): Promise<Response> {
  const { publicKey } = await getJson<{ publicKey: string }>(
    '/payments/tokenization-key',
    signal,
  )
  const payload = await encryptCard(card, publicKey)

  return fetch(`${env.paymentGatewayUrl}/tokens/cards`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.paymentGatewayPublicKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ payload }),
    signal,
  })
}

/** Encrypts the card in the browser and exchanges it for a token with the payment gateway. */
export async function tokenizeCard(
  card: CardDetails,
  installments: number,
  signal?: AbortSignal,
): Promise<TokenizedCard> {
  let response: Response
  try {
    response = await requestToken(card, signal)
  } catch {
    // The original error is dropped on purpose, so nothing about the card can leak through it.
    throw new CardTokenizationError('unavailable')
  }

  if (!response.ok) {
    const isCardProblem = response.status === 400 || response.status === 422
    throw new CardTokenizationError(isCardProblem ? 'rejected' : 'unavailable')
  }

  const { data } = (await response.json()) as TokenResponse
  return { token: data.id, brand: data.brand, lastFour: data.last_four, installments }
}
