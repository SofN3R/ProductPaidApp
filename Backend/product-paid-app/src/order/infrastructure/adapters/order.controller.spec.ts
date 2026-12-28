import { jest } from '@jest/globals';
import { BadRequestException, ConflictException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { ProductNotFoundError, ProductRepositoryError } from '../../../product/application/errors/product.errors';
import {
  InsufficientStockError,
  InvalidOrderRequestError,
  OrderRepositoryError,
} from '../../application/errors/order.errors';
import { CreateOrderUseCase } from '../../application/usecases/create-order.usecase';
import { OrderController } from './order.controller';

describe('OrderController', () => {
  const makeController = () => {
    const createOrder = { execute: jest.fn() } as unknown as jest.Mocked<CreateOrderUseCase>;
    return { controller: new OrderController(createOrder), createOrder };
  };

  it('returns the created order result', async () => {
    const { controller, createOrder } = makeController();
    const response = { orderNumber: 'ORD-test', status: 'PENDING' };
    createOrder.execute.mockResolvedValue({ ok: true, value: response } as never);
    await expect(controller.create({})).resolves.toEqual(response);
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
