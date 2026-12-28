import { jest } from '@jest/globals';
import { failure, success } from '../../../shared/application/result';
import { MoneyCop, UUID } from '../../../shared/domain/vo/primitives.vo';
import { PaymentEntity, type PaymentProps } from '../../domain/entities/payment.entity';
import {
  OrderAlreadyPaidError,
  PaymentProviderUnavailableError,
  PaymentRejectedError,
} from '../errors/payment.errors';
import type { PaymentGatewayPort, ProviderTransaction } from '../ports/payment-gateway.port';
import type { PaymentRepositoryPort } from '../ports/payment-repository.port';
import { CreatePaymentUseCase } from './create-payment.usecase';
import { GetAcceptanceContractsUseCase } from './get-acceptance-contracts.usecase';
import { GetPaymentUseCase } from './get-payment.usecase';
import { GetTokenizationKeyUseCase } from './get-tokenization-key.usecase';
import { ReconcilePendingPaymentsUseCase } from './reconcile-pending-payments.usecase';
import { SyncPaymentUseCase } from './sync-payment.usecase';

const orderId = 'fa13a2e4-c5e3-4b67-9769-8d60e3543701';
const paymentId = '2c4722bf-5a04-44ed-9f58-030edee0e906';
const make = (overrides: Partial<PaymentProps> = {}) =>
  new PaymentEntity({
    id: new UUID(paymentId),
    orderId: new UUID(orderId),
    transactionNumber: 'PAY-1',
    externalTransactionNumber: null,
    status: 'PENDING',
    amountCop: new MoneyCop(58000),
    installments: 1,
    cardBrand: null,
    cardLastDigits: null,
    providerStatusMessage: null,
    createdAt: new Date(),
    approvedAt: null,
    ...overrides,
  });
const transaction: ProviderTransaction = {
  externalTransactionNumber: 'ext-1',
  status: 'APPROVED',
  cardBrand: 'VISA',
  cardLastDigits: '4242',
  statusMessage: null,
};
const body = { cardToken: 'tok', installments: 1, acceptanceToken: 'terms', personalDataAuthToken: 'data' };

describe('payment use cases', () => {
  let payments: jest.Mocked<PaymentRepositoryPort>;
  let gateway: jest.Mocked<PaymentGatewayPort>;
  let create: CreatePaymentUseCase;
  let sync: SyncPaymentUseCase;
  const pending = make();
  const approved = make({ status: 'APPROVED' });

  beforeEach(() => {
    payments = {
      start: jest.fn(),
      applyTransaction: jest.fn(),
      findById: jest.fn(),
      findPendingCreatedBefore: jest.fn(),
    };
    gateway = {
      getAcceptanceContracts: jest.fn(),
      getTokenizationKey: jest.fn(),
      charge: jest.fn(),
      findById: jest.fn(),
      findByReference: jest.fn(),
    };
    payments.start.mockResolvedValue(success({ payment: pending, customerEmail: 'buyer@example.com' }));
    payments.applyTransaction.mockResolvedValue(approved);
    gateway.charge.mockResolvedValue(success(transaction));
    create = new CreatePaymentUseCase(payments, gateway);
    sync = new SyncPaymentUseCase(payments, gateway);
  });

  describe('CreatePaymentUseCase', () => {
    it('charges the amount stored for the order and saves the provider result', async () => {
      const result = await create.execute(orderId, { ...body, amount: 1 });

      expect(result).toEqual(success(approved));
      expect(gateway.charge.mock.calls[0][0]).toMatchObject({
        reference: 'PAY-1',
        amount: new MoneyCop(58000),
        customerEmail: 'buyer@example.com',
        cardToken: 'tok',
      });
      expect(payments.applyTransaction.mock.calls).toEqual([[pending.props.id, transaction]]);
    });

    it('uses a different reference for each attempt', async () => {
      await create.execute(orderId, body);
      await create.execute(orderId, body);
      const [first, second] = payments.start.mock.calls.map(([data]) => data.transactionNumber);
      expect(first).toMatch(/^PAY-[0-9A-F]{32}$/);
      expect(second).not.toBe(first);
    });

    it.each([
      ['order id', 'nope', body],
      ['body', orderId, null],
      ['cardToken', orderId, { ...body, cardToken: ' ' }],
      ['missing installments', orderId, { ...body, installments: undefined }],
      ['fractional installments', orderId, { ...body, installments: 1.5 }],
      ['zero installments', orderId, { ...body, installments: 0 }],
      ['too many installments', orderId, { ...body, installments: 37 }],
      ['acceptanceToken', orderId, { ...body, acceptanceToken: 5 }],
      ['personalDataAuthToken', orderId, { ...body, personalDataAuthToken: '' }],
    ])('rejects an invalid %s before reserving stock', async (_name, id, input) => {
      const result = await create.execute(id, input);
      expect(result).toMatchObject({ ok: false, error: { code: 'INVALID_PAYMENT_REQUEST' } });
      expect(payments.start.mock.calls).toHaveLength(0);
    });

    it('does not charge when the payment cannot start', async () => {
      payments.start.mockResolvedValue(failure(new OrderAlreadyPaidError()));
      expect(await create.execute(orderId, body)).toMatchObject({ ok: false, error: { code: 'ORDER_ALREADY_PAID' } });
      payments.start.mockRejectedValue(new Error('db'));
      expect(await create.execute(orderId, body)).toMatchObject({
        ok: false,
        error: { code: 'PAYMENT_REPOSITORY_ERROR' },
      });
      expect(gateway.charge.mock.calls).toHaveLength(0);
    });

    it('closes the attempt as ERROR when the provider rejects the data', async () => {
      const error = new PaymentRejectedError(['acceptance_token']);
      gateway.charge.mockResolvedValue(failure(error));
      expect(await create.execute(orderId, body)).toEqual(failure(error));
      expect(payments.applyTransaction.mock.calls[0][1]).toMatchObject({ status: 'ERROR' });

      payments.applyTransaction.mockRejectedValue(new Error('db'));
      expect(await create.execute(orderId, body)).toEqual(failure(error));
    });

    it('stays PENDING and keeps the stock when the outcome is unknown', async () => {
      gateway.charge.mockResolvedValue(failure(new PaymentProviderUnavailableError()));
      expect(await create.execute(orderId, body)).toEqual(success(pending));
      expect(payments.applyTransaction.mock.calls).toHaveLength(0);
    });

    it('stays PENDING when the provider result cannot be saved', async () => {
      payments.applyTransaction.mockRejectedValue(new Error('db'));
      expect(await create.execute(orderId, body)).toEqual(success(pending));
    });
  });

  describe('SyncPaymentUseCase', () => {
    it('does not query the provider for final payments', async () => {
      expect(await sync.execute(approved)).toBe(approved);
      expect(gateway.findById.mock.calls).toHaveLength(0);
    });

    it('looks up by external id when it is known', async () => {
      gateway.findById.mockResolvedValue(success(transaction));
      expect(await sync.execute(make({ externalTransactionNumber: 'ext-1' }))).toBe(approved);
      expect(gateway.findById.mock.calls).toEqual([['ext-1']]);
    });

    it('recovers a charge by reference when its response was lost', async () => {
      gateway.findByReference.mockResolvedValue(success(transaction));
      expect(await sync.execute(pending)).toBe(approved);
      expect(gateway.findByReference.mock.calls).toEqual([['PAY-1']]);
    });

    it('expires an unknown charge only after the time limit', async () => {
      gateway.findByReference.mockResolvedValue(success(null));
      expect(await sync.execute(pending)).toBe(pending);
      await sync.execute(make({ createdAt: new Date(0) }));
      expect(payments.applyTransaction.mock.calls).toHaveLength(1);
      expect(payments.applyTransaction.mock.calls[0][1]).toMatchObject({ status: 'ERROR' });
    });

    it('never expires a payment while the provider is unavailable', async () => {
      gateway.findByReference.mockResolvedValue(failure(new PaymentProviderUnavailableError()));
      const old = make({ createdAt: new Date(0) });
      expect(await sync.execute(old)).toBe(old);
      expect(payments.applyTransaction.mock.calls).toHaveLength(0);
    });
  });

  it('GetPaymentUseCase returns the payment or the matching error', async () => {
    const get = new GetPaymentUseCase(payments, sync);
    payments.findById.mockResolvedValueOnce(approved).mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('db'));
    expect(await get.execute(paymentId)).toEqual(success(approved));
    expect(await get.execute(paymentId)).toMatchObject({ error: { code: 'PAYMENT_NOT_FOUND' } });
    expect(await get.execute(paymentId)).toMatchObject({ error: { code: 'PAYMENT_REPOSITORY_ERROR' } });
    expect(await get.execute('nope')).toMatchObject({ error: { code: 'INVALID_PAYMENT_REQUEST' } });
  });

  it('ReconcilePendingPaymentsUseCase checks every payment even if one fails', async () => {
    const reconcile = new ReconcilePendingPaymentsUseCase(payments, sync);
    gateway.findByReference.mockResolvedValue(success(transaction));
    payments.findPendingCreatedBefore.mockResolvedValue([pending, make()]);
    expect(await reconcile.execute()).toEqual(success(2));

    payments.applyTransaction.mockClear();
    payments.applyTransaction.mockRejectedValueOnce(new Error('db'));
    expect(await reconcile.execute()).toMatchObject({ ok: false });
    expect(payments.applyTransaction.mock.calls).toHaveLength(2);

    payments.findPendingCreatedBefore.mockRejectedValue(new Error('db'));
    expect(await reconcile.execute()).toMatchObject({ ok: false });
  });

  it('GetTokenizationKeyUseCase returns the encryption key of the provider', async () => {
    const key = success({ publicKey: 'pem' });
    gateway.getTokenizationKey.mockResolvedValue(key);
    expect(await new GetTokenizationKeyUseCase(gateway).execute()).toBe(key);
  });

  it('GetAcceptanceContractsUseCase returns the contracts of the provider', async () => {
    const contract = { token: 't', permalink: 'https://example.com/terms.pdf' };
    const contracts = success({ termsAndConditions: contract, personalDataAuthorization: contract });
    gateway.getAcceptanceContracts.mockResolvedValue(contracts);
    expect(await new GetAcceptanceContractsUseCase(gateway).execute()).toBe(contracts);
  });
});
