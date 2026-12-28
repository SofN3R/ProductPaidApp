import { jest } from '@jest/globals';
import { BadRequestException, ConflictException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { ProductNotFoundError, ProductRepositoryError } from '../../../product/application/errors/product.errors';
import {
  InsufficientStockError,
  InvalidOrderRequestError,
  OrderNotFoundError,
  OrderRepositoryError,
} from '../../application/errors/order.errors';
import { CreateOrderUseCase } from '../../application/usecases/create-order.usecase';
import { GetOrderUseCase } from '../../application/usecases/get-order.usecase';
import { OrderController } from './order.controller';

describe('OrderController', () => {
  const makeController = () => {
    const createOrder = { execute: jest.fn() } as unknown as jest.Mocked<CreateOrderUseCase>;
    const getOrder = { execute: jest.fn() } as unknown as jest.Mocked<GetOrderUseCase>;
    return { controller: new OrderController(createOrder, getOrder), createOrder, getOrder };
  };

  it('returns the created order result', async () => {
    const { controller, createOrder } = makeController();
    const response = { orderNumber: 'ORD-test', status: 'PENDING' };
    createOrder.execute.mockResolvedValue({ ok: true, value: response } as never);
    await expect(controller.create({})).resolves.toEqual(response);
  });

  it('returns an order by id', async () => {
    const { controller, getOrder } = makeController();
    const order = { id: 'order-id', status: 'PENDING', lastPayment: null };
    getOrder.execute.mockResolvedValue({ ok: true, value: order } as never);
    await expect(controller.findById('order-id')).resolves.toBe(order);
  });

  it.each([
    [400, new InvalidOrderRequestError('Order id must be a UUID')],
    [404, new OrderNotFoundError()],
    [500, new OrderRepositoryError('Unable to get the order')],
  ])('maps order lookup failures to HTTP %i with their code', async (status, error) => {
    const { controller, getOrder } = makeController();
    getOrder.execute.mockResolvedValue({ ok: false, error });
    await expect(controller.findById('order-id')).rejects.toMatchObject({ status, response: { code: error.code } });
  });

  it('maps invalid input to HTTP 400', async () => {
    const { controller, createOrder } = makeController();
    createOrder.execute.mockResolvedValue({ ok: false, error: new InvalidOrderRequestError('Invalid input') });
    await expect(controller.create({})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('maps a missing product to HTTP 404', async () => {
    const { controller, createOrder } = makeController();
    createOrder.execute.mockResolvedValue({ ok: false, error: new ProductNotFoundError('product-id') });
    await expect(controller.create({})).rejects.toBeInstanceOf(NotFoundException);
  });

  it('maps insufficient stock to HTTP 409 with stock details', async () => {
    const { controller, createOrder } = makeController();
    createOrder.execute.mockResolvedValue({
      ok: false,
      error: new InsufficientStockError('product-id', 2, 3),
    });
    await expect(controller.create({})).rejects.toMatchObject({
      status: 409,
      response: { available: 2, requested: 3 },
    });
  });

  it.each([
    new ProductRepositoryError(),
    new OrderRepositoryError(),
  ])('maps repository errors to HTTP 500', async (error) => {
    const { controller, createOrder } = makeController();
    createOrder.execute.mockResolvedValue({ ok: false, error } as never);
    await expect(controller.create({})).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});
