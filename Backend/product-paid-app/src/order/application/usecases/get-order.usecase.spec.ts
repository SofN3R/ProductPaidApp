import { jest } from '@jest/globals';
import type { OrderQueryPort, OrderSummary } from '../ports/order-query.port';
import { GetOrderUseCase } from './get-order.usecase';

const ID = '2c4722bf-5a04-44ed-9f58-030edee0e906';

describe('GetOrderUseCase', () => {
  const orders = { findById: jest.fn<OrderQueryPort['findById']>() };
  const useCase = new GetOrderUseCase(orders);

  beforeEach(() => orders.findById.mockReset());

  it('returns the order', async () => {
    const order = { id: ID, status: 'PENDING' } as OrderSummary;
    orders.findById.mockResolvedValue(order);
    expect(await useCase.execute(ID)).toEqual({ ok: true, value: order });
  });

  it('rejects an id that is not a UUID without querying', async () => {
    expect(await useCase.execute('nope')).toMatchObject({ ok: false, error: { code: 'INVALID_ORDER_REQUEST' } });
    expect(orders.findById).not.toHaveBeenCalled();
  });

  it('reports an order that does not exist', async () => {
    orders.findById.mockResolvedValue(null);
    expect(await useCase.execute(ID)).toMatchObject({ ok: false, error: { code: 'ORDER_NOT_FOUND' } });
  });

  it('reports a database failure', async () => {
    orders.findById.mockRejectedValue(new Error('down'));
    expect(await useCase.execute(ID)).toMatchObject({ ok: false, error: { code: 'ORDER_REPOSITORY_ERROR' } });
  });
});
