/** @jest-environment node */
// jsdom has no Web Crypto, so this file runs on Node.
import { exportSPKI, generateKeyPair, jwtDecrypt } from 'jose'
import { tokenizeCard } from './tokenizeCard.ts'

const card = { number: '4242 4242 4242 4242', cvc: '987', expiry: '08/29', holder: ' Ana Gomez ' }
const created = { data: { id: 'card-token', brand: 'VISA', last_four: '4242' } }

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>()
let keys: Awaited<ReturnType<typeof generateKeyPair>>
let publicKey: string

function mockGateway(gateway: () => Promise<Response>, key = () => Response.json({ publicKey })) {
  fetchMock.mockImplementation((url) =>
    url === '/api/payments/tokenization-key' ? Promise.resolve(key()) : gateway(),
  )
}

describe('tokenizeCard', () => {
  beforeAll(async () => {
    keys = await generateKeyPair('RSA-OAEP-256', { extractable: true })
    publicKey = await exportSPKI(keys.publicKey)
  })

  beforeEach(() => {
    fetchMock.mockReset()
    globalThis.fetch = fetchMock as unknown as typeof fetch
  })

  it('returns the token with the chosen installments', async () => {
    mockGateway(() => Promise.resolve(Response.json(created, { status: 201 })))

    await expect(tokenizeCard(card, 3)).resolves.toEqual({
      token: 'card-token',
      brand: 'VISA',
      lastFour: '4242',
      installments: 3,
    })
  })

  it('sends only the encrypted card, directly to the gateway', async () => {
    mockGateway(() => Promise.resolve(Response.json(created, { status: 201 })))
    await tokenizeCard(card, 1)

    expect(fetchMock).toHaveBeenCalledTimes(2)
    const [url, init] = fetchMock.mock.calls[1]
    expect(url).toBe('https://gateway.test/tokens/cards')
    expect(init.headers).toMatchObject({ Authorization: 'Bearer public-key' })

    const body = JSON.parse(init.body as string) as { payload: string }
    expect(Object.keys(body)).toEqual(['payload'])

    const { payload, protectedHeader } = await jwtDecrypt(body.payload, keys.privateKey)
    expect(protectedHeader).toEqual({ alg: 'RSA-OAEP-256', enc: 'A256GCM' })
    expect(payload).toEqual({
      number: '4242424242424242',
      cvc: '987',
      exp_month: '08',
      exp_year: '29',
      card_holder: 'Ana Gomez',
    })
  })

  it('does not contact the gateway when the encryption key is unavailable', async () => {
    mockGateway(jest.fn(), () =>
      Response.json({ code: 'PAYMENT_PROVIDER_UNAVAILABLE' }, { status: 502 }),
    )

    await expect(tokenizeCard(card, 1)).rejects.toMatchObject({ reason: 'unavailable' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it.each([
    [422, 'rejected'],
    [401, 'unavailable'],
    [500, 'unavailable'],
  ])('explains a gateway response with status %i as %s', async (status, reason) => {
    mockGateway(() => Promise.resolve(Response.json({}, { status })))
    await expect(tokenizeCard(card, 1)).rejects.toMatchObject({ reason })
  })

  it('treats a network failure as unavailable', async () => {
    mockGateway(() => Promise.reject(new TypeError('Failed to fetch')))
    await expect(tokenizeCard(card, 1)).rejects.toMatchObject({ reason: 'unavailable' })
  })
})
