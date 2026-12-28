import { getPayment } from './payments.ts'
import type { Payment } from './payments.ts'

export const POLL_INTERVAL_MS = 2000
export const POLL_LIMIT_MS = 30000

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', finish)
      resolve()
    }
    const timer = setTimeout(finish, ms)
    signal.addEventListener('abort', finish)
  })
}

/** Asks for the payment until it has a final status. Returns null when cancelled or out of time. */
export async function pollPayment(id: string, signal: AbortSignal): Promise<Payment | null> {
  // The limit also cancels a request that never gets an answer.
  const limit = new AbortController()
  const stop = () => limit.abort()
  const timer = setTimeout(stop, POLL_LIMIT_MS)
  signal.addEventListener('abort', stop)

  try {
    while (!signal.aborted && !limit.signal.aborted) {
      try {
        const payment = await getPayment(id, limit.signal)
        if (payment.status !== 'PENDING') return signal.aborted ? null : payment
      } catch {
        // One failed check says nothing about the payment, so the next one decides.
      }
      if (!limit.signal.aborted) await wait(POLL_INTERVAL_MS, limit.signal)
    }
    return null
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', stop)
  }
}
