import { jest } from '@jest/globals';
import type { DataSource } from 'typeorm';
import type { OrderCreationData } from '../../../application/ports/order-creation.port';
import { CustomerOrmEntity } from './customer.orm-entity';
import { DeliveryOrmEntity } from './delivery.orm-entity';
import { OrderItemOrmEntity } from './order-item.orm-entity';
import { OrderOrmEntity } from './order.orm-entity';
import { PostgresOrderRepository } from './postgres-order.repository';

const createData = (): OrderCreationData => ({
  customer: { email: 'buyer@example.com', phoneNumber: '3001234567' },
  order: {
    orderNumber: 'ORD-TEST',
    status: 'PENDING',
    itemsSubtotalCop: 30000,
    baseFeeCop: 5000,
    deliveryFeeCop: 8000,
    totalAmountCop: 43000,
  },
  items: [{
    productId: '6c73c8ad-f87e-4bb1-9996-753b589cbb72',
    quantity: 3,
    unitPriceAtPurchaseCop: 10000,
    totalPriceCop: 30000,
  }],
  delivery: {
    country: 'Colombia', city: 'Bogotá', department: 'Cundinamarca', locality: null,
    address: 'Calle 1', postalCode: null, unitDetails: null,
    customerFullName: 'Buyer', customerPhone: '3001234567',
  },
});

const setup = (existingCustomer: CustomerOrmEntity | null) => {
  const savedCustomer = existingCustomer ?? ({ id: 'fa13a2e4-c5e3-4b67-9769-8d60e3543701' } as CustomerOrmEntity);
  const customerRepository = {
    findOne: jest.fn().mockResolvedValue(existingCustomer),
    create: jest.fn((value) => value),
    save: jest.fn().mockResolvedValue(savedCustomer),
  };
  const orderRepository = {
    create: jest.fn((value) => value),
    save: jest.fn().mockImplementation(async (value) => ({ ...value, id: '2c4722bf-5a04-44ed-9f58-030edee0e906' })),
  };
  const itemRepository = {
    create: jest.fn((value) => value),
    save: jest.fn().mockImplementation(async (value) => value),
  };
  const deliveryRepository = {
    create: jest.fn((value) => value),
    save: jest.fn().mockImplementation(async (value) => ({ ...value, id: 'a81bc54f-3e88-4e80-b45b-97c15c25be61' })),
  };
  const repositories = new Map([
    [CustomerOrmEntity, customerRepository],
    [OrderOrmEntity, orderRepository],
    [OrderItemOrmEntity, itemRepository],
    [DeliveryOrmEntity, deliveryRepository],
  ]);
  const manager = {
    getRepository: jest.fn((entity: unknown) => repositories.get(entity as never)),
  };
  const dataSource = {
    transaction: jest.fn(async (callback: (transactionManager: unknown) => Promise<unknown>) => callback(manager)),
  } as unknown as DataSource;
  return { adapter: new PostgresOrderRepository(dataSource), customerRepository, orderRepository, itemRepository, deliveryRepository, dataSource };
};

describe('PostgresOrderRepository', () => {
  it('creates customer, order, items and delivery in one transaction', async () => {
    const context = setup(null);
    const saved = await context.adapter.create(createData());

    expect(context.dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(context.customerRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'buyer@example.com', phoneNumber: '3001234567' }),
    );
    expect(context.orderRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        customerId: 'fa13a2e4-c5e3-4b67-9769-8d60e3543701',
        itemsSubtotalCop: '30000',
        totalAmountCop: '43000',
      }),
    );
    expect(context.itemRepository.save).toHaveBeenCalledWith([
      expect.objectContaining({ quantity: 3, unitPriceAtPurchaseCop: '10000', totalPriceCop: '30000' }),
    ]);
    expect(context.deliveryRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: '2c4722bf-5a04-44ed-9f58-030edee0e906', city: 'Bogotá' }),
    );
    expect(saved).toEqual({
      id: '2c4722bf-5a04-44ed-9f58-030edee0e906',
      customerId: 'fa13a2e4-c5e3-4b67-9769-8d60e3543701',
      deliveryId: 'a81bc54f-3e88-4e80-b45b-97c15c25be61',
      createdAt: expect.any(Date),
    });
  });

  it('reuses an existing customer and refreshes their phone number', async () => {
    const existingCustomer = {
      id: 'fa13a2e4-c5e3-4b67-9769-8d60e3543701',
      email: 'buyer@example.com',
      phoneNumber: '3000000000',
    } as CustomerOrmEntity;
    const context = setup(existingCustomer);
    await context.adapter.create(createData());
    expect(context.customerRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: existingCustomer.id, phoneNumber: '3001234567' }),
    );
  });
});
