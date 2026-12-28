import { MoneyCop, UUID } from '../../../shared/domain/vo/primitives.vo';
import { PaymentEntity, UNCONFIRMED_PAYMENT_TTL_MS, type PaymentProps } from './payment.entity';

const createdAt = new Date('2026-01-01T12:00:00.000Z');
const make = (overrides: Partial<PaymentProps> = {}) =>
  new PaymentEntity({
    id: new UUID('2c4722bf-5a04-44ed-9f58-030edee0e906'),
    orderId: new UUID('fa13a2e4-c5e3-4b67-9769-8d60e3543701'),
    transactionNumber: 'PAY-1',
    externalTransactionNumber: null,
    status: 'PENDING',
    amountCop: new MoneyCop(58000),
    installments: 1,
    cardBrand: null,
    cardLastDigits: null,
    providerStatusMessage: null,
    createdAt,
    approvedAt: null,
    ...overrides,
  });

describe('PaymentEntity', () => {
  it.each([0, -1, 1.5])('rejects %p installments', (installments) => {
    expect(() => make({ installments })).toThrow('installments');
  });

  it('expires only when pending, unknown to the provider and older than the limit', () => {
    const late = new Date(createdAt.getTime() + UNCONFIRMED_PAYMENT_TTL_MS + 1);
    expect(make().hasExpiredUnconfirmed(late)).toBe(true);
    expect(make().hasExpiredUnconfirmed(new Date(late.getTime() - 1))).toBe(false);
    expect(make({ externalTransactionNumber: 'ext-1' }).hasExpiredUnconfirmed(late)).toBe(false);
    expect(make({ status: 'APPROVED' }).hasExpiredUnconfirmed(late)).toBe(false);
  });

  it('serializes to primitives', () => {
    expect(make().toPrimitives()).toMatchObject({
      amountCop: 58000,
      status: 'PENDING',
      createdAt: '2026-01-01T12:00:00.000Z',
      approvedAt: null,
    });
    expect(make({ approvedAt: createdAt }).toPrimitives().approvedAt).toBe('2026-01-01T12:00:00.000Z');
  });
});
