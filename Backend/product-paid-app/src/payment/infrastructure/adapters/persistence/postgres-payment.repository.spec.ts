import { jest } from '@jest/globals';
import type { DataSource } from 'typeorm';
import { UUID } from '../../../../shared/domain/vo/primitives.vo';
import { CustomerOrmEntity } from '../../../../order/infrastructure/adapters/persistence/customer.orm-entity';
import { OrderItemOrmEntity } from '../../../../order/infrastructure/adapters/persistence/order-item.orm-entity';
import { OrderOrmEntity } from '../../../../order/infrastructure/adapters/persistence/order.orm-entity';
import { ProductOrmEntity } from '../../../../product/infrastructure/adapters/persistence/product.orm-entity';
import type { ProviderTransaction } from '../../../application/ports/payment-gateway.port';
import { PaymentOrmEntity } from './payment.orm-entity';
import { PostgresPaymentRepository } from './postgres-payment.repository';

const id = new UUID('2c4722bf-5a04-44ed-9f58-030edee0e906');
const orderId = new UUID('fa13a2e4-c5e3-4b67-9769-8d60e3543701');
const data = { orderId, transactionNumber: 'PAY-1', installments: 1 };
const row = (overrides: Partial<PaymentOrmEntity> = {}) =>
  ({
    id: id.value,
    orderId: orderId.value,
    transactionNumber: 'PAY-1',
    externalTransactionNumber: null,
    status: 'PENDING',
    installments: 1,
    amountCop: '58000',
    cardBrand: null,
    cardLastDigits: null,
    providerStatusMessage: null,
    createdAt: new Date(),
    approvedAt: null,
    ...overrides,
  }) as PaymentOrmEntity;
const transaction = (overrides: Partial<ProviderTransaction> = {}): ProviderTransaction => ({
  externalTransactionNumber: 'ext-1',
  status: 'APPROVED',
  cardBrand: 'VISA',
  cardLastDigits: '4242',
  statusMessage: null,
  ...overrides,
});

const setup = () => {
  const mock = () => jest.fn<(...args: any[]) => Promise<any>>();
  const orders = { findOne: mock(), update: mock() };
  const payments = {
    findOne: mock(),
    findOneOrFail: mock(),
    find: mock(),
    create: jest.fn((value: object) => value),
    save: mock().mockImplementation(async (value: object) => ({ id: id.value, ...value })),
  };
  const products = { decrement: mock(), increment: mock() };
  const items = { find: mock() };
  const customers = { findOneOrFail: mock() };
  orders.findOne.mockResolvedValue({ id: orderId.value, status: 'PENDING', totalAmountCop: '58000', customerId: 'c' });
  payments.findOne.mockResolvedValue(null);
  products.decrement.mockResolvedValue({ affected: 1 });
  items.find.mockResolvedValue([{ productId: 'product-1', quantity: 2 }]);
  customers.findOneOrFail.mockResolvedValue({ email: 'buyer@example.com' });

  const repositories = new Map<unknown, unknown>([
    [OrderOrmEntity, orders],
    [PaymentOrmEntity, payments],
    [ProductOrmEntity, products],
    [OrderItemOrmEntity, items],
    [CustomerOrmEntity, customers],
  ]);
  const manager = { getRepository: (entity: unknown) => repositories.get(entity) };
  const dataSource = { ...manager, transaction: (work: (m: unknown) => unknown) => work(manager) };
  const repository = new PostgresPaymentRepository(dataSource as unknown as DataSource);
  return { repository, orders, payments, products };
};

describe('PostgresPaymentRepository', () => {
  it('reserves stock and records a PENDING payment for the order total', async () => {
    const { repository, orders, products } = setup();
    const result = await repository.start(data);

    expect(result).toMatchObject({ ok: true, value: { customerEmail: 'buyer@example.com' } });
    if (result.ok) {
      expect(result.value.payment.toPrimitives()).toMatchObject({ status: 'PENDING', amountCop: 58000 });
    }
    expect(orders.findOne.mock.calls[0][0]).toMatchObject({ lock: { mode: 'pessimistic_write' } });
    expect(products.decrement.mock.calls[0][0]).toMatchObject({ id: 'product-1', isActive: true });
    expect(products.decrement.mock.calls[0].slice(1)).toEqual(['stockQuantity', 2]);
  });

  it('returns a business error without creating a payment', async () => {
    const missing = setup();
    missing.orders.findOne.mockResolvedValue(null);
    expect(await missing.repository.start(data)).toMatchObject({ error: { code: 'ORDER_NOT_FOUND' } });

    const paid = setup();
    paid.orders.findOne.mockResolvedValue({ id: orderId.value, status: 'PAID' });
    expect(await paid.repository.start(data)).toMatchObject({ error: { code: 'ORDER_ALREADY_PAID' } });

    const busy = setup();
    busy.payments.findOne.mockResolvedValue(row());
    expect(await busy.repository.start(data)).toMatchObject({
      error: { code: 'PAYMENT_IN_PROGRESS', paymentId: id.value },
    });

    const empty = setup();
    empty.products.decrement.mockResolvedValue({ affected: 0 });
    expect(await empty.repository.start(data)).toMatchObject({
      error: { code: 'STOCK_UNAVAILABLE', productId: 'product-1' },
    });
    for (const { payments } of [missing, paid, busy, empty]) expect(payments.save).not.toHaveBeenCalled();
  });

  it('propagates unexpected database errors', async () => {
    const { repository, orders } = setup();
    orders.findOne.mockRejectedValue(new Error('connection lost'));
    await expect(repository.start(data)).rejects.toThrow('connection lost');
  });

  it('marks the order as PAID when approved and keeps the stock reserved', async () => {
    const { repository, orders, payments, products } = setup();
    payments.findOneOrFail.mockResolvedValue(row());
    const payment = await repository.applyTransaction(id, transaction());

    expect(payment.props).toMatchObject({ status: 'APPROVED', externalTransactionNumber: 'ext-1', cardBrand: 'VISA' });
    expect(payment.props.approvedAt).toBeInstanceOf(Date);
    expect(orders.update.mock.calls).toEqual([[{ id: orderId.value }, { status: 'PAID' }]]);
    expect(products.increment).not.toHaveBeenCalled();
  });

  it.each(['DECLINED', 'ERROR', 'VOIDED'] as const)('returns the stock when the payment is %s', async (status) => {
    const { repository, orders, payments, products } = setup();
    payments.findOneOrFail.mockResolvedValue(row({ externalTransactionNumber: 'ext-0', cardBrand: 'VISA' }));
    const payment = await repository.applyTransaction(
      id,
      transaction({ status, externalTransactionNumber: null, cardBrand: null, statusMessage: 'x'.repeat(300) }),
    );

    expect(payment.props).toMatchObject({ status, externalTransactionNumber: 'ext-0', cardBrand: 'VISA' });
    expect(payment.props.providerStatusMessage).toHaveLength(255);
    expect(products.increment.mock.calls).toEqual([[{ id: 'product-1' }, 'stockQuantity', 2]]);
    expect(orders.update).not.toHaveBeenCalled();
  });

  it('only stores the provider data while it is still PENDING', async () => {
    const { repository, orders, payments, products } = setup();
    payments.findOneOrFail.mockResolvedValue(row());
    const payment = await repository.applyTransaction(id, transaction({ status: 'PENDING' }));
    expect(payment.props).toMatchObject({ status: 'PENDING', externalTransactionNumber: 'ext-1' });
    expect(orders.update).not.toHaveBeenCalled();
    expect(products.increment).not.toHaveBeenCalled();
  });

  it('ignores a result for a payment that is already final', async () => {
    const { repository, payments, products } = setup();
    payments.findOneOrFail.mockResolvedValue(row({ status: 'DECLINED' }));
    expect((await repository.applyTransaction(id, transaction({ status: 'ERROR' }))).props.status).toBe('DECLINED');
    expect(products.increment).not.toHaveBeenCalled();
    expect(payments.save).not.toHaveBeenCalled();
  });

  it('reads one payment or the pending ones', async () => {
    const { repository, payments } = setup();
    payments.findOne.mockResolvedValueOnce(row()).mockResolvedValueOnce(null);
    payments.find.mockResolvedValue([row()]);
    expect((await repository.findById(id))?.props.id).toEqual(id);
    expect(await repository.findById(id)).toBeNull();
    expect(await repository.findPendingCreatedBefore(new Date(), 20)).toHaveLength(1);
  });
});
