import { POLL_INTERVAL_MS, POLL_LIMIT_MS, pollPayment } from './pollPayment.ts'

const fetchMock = jest.fn()
const answer = (status: string) => ({
  ok: true,
  json: () => Promise.resolve({ id: 'payment-1', status }),
})

describe('pollPayment', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    fetchMock.mockReset().mockResolvedValue(answer('PENDING'))
    globalThis.fetch = fetchMock as unknown as typeof fetch
  })

  afterEach(() => jest.useRealTimers())

  it('waits two seconds between checks and stops at the final status', async () => {
    fetchMock.mockResolvedValueOnce(answer('PENDING')).mockResolvedValueOnce(answer('APPROVED'))
    const result = pollPayment('payment-1', new AbortController().signal)

    await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS - 1)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await jest.advanceTimersByTimeAsync(1)
    await expect(result).resolves.toMatchObject({ status: 'APPROVED' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('gives up after the limit', async () => {
    const result = pollPayment('payment-1', new AbortController().signal)

    await jest.advanceTimersByTimeAsync(POLL_LIMIT_MS)
    await expect(result).resolves.toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(POLL_LIMIT_MS / POLL_INTERVAL_MS)

    await jest.advanceTimersByTimeAsync(POLL_LIMIT_MS)
    expect(fetchMock).toHaveBeenCalledTimes(POLL_LIMIT_MS / POLL_INTERVAL_MS)
  })

  it('keeps checking after a failed request', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(answer('DECLINED'))
    const result = pollPayment('payment-1', new AbortController().signal)

    await jest.advanceTimersByTimeAsync(POLL_INTERVAL_MS)
    await expect(result).resolves.toMatchObject({ status: 'DECLINED' })
  })

  it('stops as soon as it is cancelled', async () => {
    const controller = new AbortController()
    const result = pollPayment('payment-1', controller.signal)
    await jest.advanceTimersByTimeAsync(0)
    controller.abort()

    await expect(result).resolves.toBeNull()
    await jest.advanceTimersByTimeAsync(POLL_LIMIT_MS)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
