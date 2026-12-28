import { createHash } from 'node:crypto';
import { jest } from '@jest/globals';
import { MoneyCop } from '../../../../shared/domain/vo/primitives.vo';
import { loadPaymentProviderConfig } from '../../config/payment-provider.config';
import { HttpPaymentGateway } from './http-payment.gateway';

const env = {
  PAYMENT_PROVIDER_URL: 'https://provider.test/v1/',
  PAYMENT_PROVIDER_PUBLIC_KEY: 'pub',
  PAYMENT_PROVIDER_PRIVATE_KEY: 'prv',
  PAYMENT_PROVIDER_INTEGRITY_SECRET: 'secret',
};
const charge = {
  reference: 'PAY-1',
  amount: new MoneyCop(58000),
  customerEmail: 'buyer@example.com',
  cardToken: 'tok',
  installments: 2,
  acceptanceToken: 'terms',
  personalDataAuthToken: 'data',
};
const dto = {
  id: 'ext-1',
  status: 'PENDING',
  status_message: null,
  payment_method: { extra: { brand: 'VISA', last_four: '4242' } },
};
const transaction = {
  externalTransactionNumber: 'ext-1',
  status: 'PENDING',
  cardBrand: 'VISA',
  cardLastDigits: '4242',
  statusMessage: null,
};
const unavailable = { ok: false, error: { code: 'PAYMENT_PROVIDER_UNAVAILABLE' } };

describe('HttpPaymentGateway', () => {
  const gateway = new HttpPaymentGateway(loadPaymentProviderConfig(env));
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  const reply = (status: number, body: unknown) =>
    fetchMock.mockResolvedValue(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));

  beforeEach(() => {
    fetchMock = jest.spyOn(globalThis, 'fetch');
  });
  afterEach(() => fetchMock.mockRestore());

  it('fails at startup when a credential is missing', () => {
    expect(() => loadPaymentProviderConfig({ ...env, PAYMENT_PROVIDER_PRIVATE_KEY: ' ' })).toThrow(
      'PAYMENT_PROVIDER_PRIVATE_KEY',
    );
  });

  it('sends the amount in cents, signed, with the private key', async () => {
    reply(201, { data: dto });
    expect(await gateway.charge(charge)).toEqual({ ok: true, value: transaction });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://provider.test/v1/transactions');
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer prv' });
    expect(JSON.parse(init?.body as string)).toEqual({
      amount_in_cents: 5800000,
      currency: 'COP',
      customer_email: 'buyer@example.com',
      payment_method_type: 'CARD',
      payment_method: { type: 'CARD', token: 'tok', installments: 2 },
      reference: 'PAY-1',
      signature: createHash('sha256').update('PAY-15800000COPsecret').digest('hex'),
      acceptance_token: 'terms',
      accept_personal_auth: 'data',
    });
  });

  it('reports which fields the provider rejected', async () => {
    reply(422, { error: { messages: { acceptance_token: ['used'] } } });
    expect(await gateway.charge(charge)).toMatchObject({
      ok: false,
      error: { code: 'PAYMENT_REJECTED', fields: ['acceptance_token'] },
    });
    reply(401, 'not json');
    expect(await gateway.charge(charge)).toMatchObject({ error: { code: 'PAYMENT_REJECTED', fields: [] } });
  });

  it.each([408, 429, 500, 503])('treats HTTP %p as an unknown outcome, not a rejection', async (status) => {
    reply(status, {});
    expect(await gateway.charge(charge)).toMatchObject(unavailable);
  });

  it('treats a network failure or an unexpected body as an unknown outcome', async () => {
    fetchMock.mockRejectedValue(new Error('timeout'));
    expect(await gateway.charge(charge)).toMatchObject(unavailable);
    expect(await gateway.findById('ext-1')).toMatchObject(unavailable);
    expect(await gateway.findByReference('PAY-1')).toMatchObject(unavailable);
    expect(await gateway.getAcceptanceContracts()).toMatchObject(unavailable);
    expect(await gateway.getTokenizationKey()).toMatchObject(unavailable);
    reply(201, { data: { id: 'ext-1', status: 'NEW' } });
    expect(await gateway.charge(charge)).toMatchObject(unavailable);
  });

  it('does not send an amount that cannot be represented exactly', async () => {
    const result = await gateway.charge({ ...charge, amount: new MoneyCop(Number.MAX_SAFE_INTEGER) });
    expect(result).toMatchObject({ error: { code: 'PAYMENT_REJECTED', fields: ['amount_in_cents'] } });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('finds a transaction by id', async () => {
    reply(200, { data: { id: 'ext-1', status: 'APPROVED' } });
    expect(await gateway.findById('ext-1')).toEqual({
      ok: true,
      value: { ...transaction, status: 'APPROVED', cardBrand: null, cardLastDigits: null },
    });
  });

  it('finds by reference and distinguishes "does not exist" from "unknown"', async () => {
    reply(200, { data: [dto] });
    expect(await gateway.findByReference('PAY-1')).toEqual({ ok: true, value: transaction });
    reply(200, { data: [] });
    expect(await gateway.findByReference('PAY-1')).toEqual({ ok: true, value: null });
    reply(500, {});
    expect(await gateway.findByReference('PAY-1')).toMatchObject(unavailable);
  });

  it('returns the key that encrypts the card using the public credential', async () => {
    const publicKey = '-----BEGIN PUBLIC KEY-----\nabc\n-----END PUBLIC KEY-----';
    reply(200, { data: { publicKey } });
    expect(await gateway.getTokenizationKey()).toEqual({ ok: true, value: { publicKey } });
    expect(fetchMock.mock.calls[0][0]).toBe('https://provider.test/v1/tokens/keys/tokenization');
    expect(fetchMock.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer pub' });
  });

  it.each([{}, { data: { publicKey: 'nope' } }])('does not hand out an invalid encryption key: %j', async (body) => {
    reply(200, body);
    expect(await gateway.getTokenizationKey()).toMatchObject(unavailable);
  });

  it('returns both acceptance contracts using the public key', async () => {
    reply(200, {
      data: {
        presigned_acceptance: { acceptance_token: 'a', permalink: 'https://x.test/a.pdf' },
        presigned_personal_data_auth: { acceptance_token: 'b', permalink: 'https://x.test/b.pdf' },
      },
    });
    expect(await gateway.getAcceptanceContracts()).toEqual({
      ok: true,
      value: {
        termsAndConditions: { token: 'a', permalink: 'https://x.test/a.pdf' },
        personalDataAuthorization: { token: 'b', permalink: 'https://x.test/b.pdf' },
      },
    });
    expect(fetchMock.mock.calls[0][1]?.headers).toEqual({ 'x-merchant-public-key': 'pub' });
  });
});
