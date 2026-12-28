import { ApiError, getJson, postJson } from './httpClient.ts'

const fetchMock = jest.fn()

describe('httpClient', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    globalThis.fetch = fetchMock as unknown as typeof fetch
  })

  it('sends the body as JSON and returns the response', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: () => Promise.resolve({ id: 'order-1' }) })

    await expect(postJson('/orders', { quantity: 2 })).resolves.toEqual({ id: 'order-1' })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/orders',
      expect.objectContaining({ method: 'POST', body: '{"quantity":2}' }),
    )
  })

  it('keeps the status, code and details of an error', async () => {
    const body = { statusCode: 409, code: 'PAYMENT_IN_PROGRESS', paymentId: 'payment-1' }
    fetchMock.mockResolvedValue({ ok: false, status: 409, json: () => Promise.resolve(body) })

    const error = await postJson('/orders/1/payments', {}).catch((reason: unknown) => reason)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, code: 'PAYMENT_IN_PROGRESS', details: body })
  })

  it.each([
    ['is not JSON', () => Promise.reject(new SyntaxError('Unexpected token'))],
    ['is not an object', () => Promise.resolve(null)],
  ])('still reports the status when the error body %s', async (_case, json) => {
    fetchMock.mockResolvedValue({ ok: false, status: 502, json })

    await expect(getJson('/products')).rejects.toMatchObject({
      status: 502,
      code: null,
      details: {},
    })
  })
})
