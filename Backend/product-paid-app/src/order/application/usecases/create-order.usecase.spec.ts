import { jest } from '@jest/globals';
import { MoneyCop, UUID } from '../../../shared/domain/vo/primitives.vo';
import { ProductNotFoundError, ProductRepositoryError } from '../../../product/application/errors/product.errors';
import type { ProductRepositoryPort } from '../../../product/application/ports/product-repository.port';
import { ProductEntity } from '../../../product/domain/entities/product.entity';
import {
  ImageUrl,
  ProductBrand,
  ProductDescription,
  ProductName,
  StockQuantity,
} from '../../../product/domain/vo/product.vo';
import {
  InsufficientStockError,
  InvalidOrderRequestError,
  OrderRepositoryError,
} from '../errors/order.errors';
import type { OrderCreationData, OrderCreationPort } from '../ports/order-creation.port';
import { CreateOrderUseCase } from './create-order.usecase';

const product = new ProductEntity(
  new UUID('6c73c8ad-f87e-4bb1-9996-753b589cbb72'),
  new UUID('de125890-f63d-4cd0-9e3a-e2c663f992ae'),
  new ProductName('T-Shirt'),
  new ProductBrand('Acme'),
  new ProductDescription('Cotton t-shirt'),
  new ImageUrl('https://example.com/tshirt.jpg'),
  new MoneyCop(10000),
  new StockQuantity(5),
  true,
);
const id = '6c73c8ad-f87e-4bb1-9996-753b589cbb72';
const validInput = {
  customer: { email: ' Buyer@Example.com ', phoneNumber: '3001234567' },
  items: [{ productId: id, quantity: 2 }, { productId: id, quantity: 1 }],
  delivery: {
    country: 'Colombia',
    city: 'Bogotá D.C.',
    address: 'Calle 1 # 2-3',
    customerFullName: 'Buyer Name',
    customerPhone: '3001234567',
  },
};
const persisted = {
  id: '2c4722bf-5a04-44ed-9f58-030edee0e906',
  customerId: 'fa13a2e4-c5e3-4b67-9769-8d60e3543701',
  deliveryId: 'a81bc54f-3e88-4e80-b45b-97c15c25be61',
  createdAt: new Date('2026-01-01T12:00:00.000Z'),
};

describe('CreateOrderUseCase', () => {
  let products: jest.Mocked<ProductRepositoryPort>;
  let orders: jest.Mocked<OrderCreationPort>;
  let useCase: CreateOrderUseCase;

  beforeEach(() => {
    products = { findAll: jest.fn(), findById: jest.fn(), findByIds: jest.fn() };
    orders = { create: jest.fn() };
    useCase = new CreateOrderUseCase(products, orders);
    products.findByIds.mockResolvedValue([product]);
    orders.create.mockResolvedValue(persisted);
  });

  it('consolidates duplicate product rows, checks stock, and calculates charges on the server', async () => {
    const result = await useCase.execute(validInput);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toMatchObject({
      id: persisted.id,
      customerId: persisted.customerId,
      deliveryId: persisted.deliveryId,
      status: 'PENDING',
      itemsSubtotalCop: 30000,
      baseFeeCop: 5000,
      deliveryFeeCop: 8000,
      totalAmountCop: 43000,
      items: [
        {
          productId: id,
          productName: 'T-Shirt',
          quantity: 3,
          unitPriceAtPurchaseCop: 10000,
          totalPriceCop: 30000,
        },
      ],
    });
    expect(products.findByIds).toHaveBeenCalledWith([new UUID(id)]);
    expect(orders.create).toHaveBeenCalledWith(
      expect.objectContaining({
        customer: { email: 'buyer@example.com', phoneNumber: '3001234567' },
        order: expect.objectContaining({
          itemsSubtotalCop: 30000,
          baseFeeCop: 5000,
          deliveryFeeCop: 8000,
          totalAmountCop: 43000,
        }),
        items: [{ productId: id, quantity: 3, unitPriceAtPurchaseCop: 10000, totalPriceCop: 30000 }],
      }),
    );
  });

  it.each([
    ['another Colombian city', { country: 'Colombia', city: 'Medellín' }, 15000],
    ['an international destination', { country: 'United States', city: 'Miami' }, 40000],
  ])('uses the correct delivery fee for %s', async (_label, destination, expectedFee) => {
    const input = { ...validInput, items: [{ productId: id, quantity: 1 }], delivery: { ...validInput.delivery, ...destination } };
    const result = await useCase.execute(input);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.deliveryFeeCop).toBe(expectedFee);
  });

  it('returns a validation error for an invalid email', async () => {
    const result = await useCase.execute({ ...validInput, customer: { email: 'invalid' } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBeInstanceOf(InvalidOrderRequestError);
    expect(products.findByIds).not.toHaveBeenCalled();
  });

  it('rejects zero quantity before querying products', async () => {
    const result = await useCase.execute({
      ...validInput,
      items: [{ productId: id, quantity: 0 }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBeInstanceOf(InvalidOrderRequestError);
    expect(products.findByIds).not.toHaveBeenCalled();
  });

  it('checks combined quantity for repeated products against stock', async () => {
    const result = await useCase.execute({
      ...validInput,
      items: [{ productId: id, quantity: 3 }, { productId: id, quantity: 3 }],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBeInstanceOf(InsufficientStockError);
      expect(result.error).toMatchObject({ available: 5, requested: 6 });
    }
    expect(orders.create).not.toHaveBeenCalled();
  });

  it('returns not found when a requested product is not active or does not exist', async () => {
    products.findByIds.mockResolvedValue([]);
    const result = await useCase.execute(validInput);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBeInstanceOf(ProductNotFoundError);
  });

  it('converts catalog failures into a typed repository failure', async () => {
    products.findByIds.mockRejectedValue(new Error('database unavailable'));
    const result = await useCase.execute(validInput);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBeInstanceOf(ProductRepositoryError);
  });

  it('converts persistence failures into a typed order failure', async () => {
    orders.create.mockRejectedValue(new Error('constraint violation'));
    const result = await useCase.execute(validInput);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBeInstanceOf(OrderRepositoryError);
  });

  it('rejects missing delivery fields and empty item lists', async () => {
    const noItems = await useCase.execute({ ...validInput, items: [] });
    const noDeliveryAddress = await useCase.execute({
      ...validInput,
      delivery: { ...validInput.delivery, address: ' ' },
    });
    expect(noItems.ok).toBe(false);
    expect(noDeliveryAddress.ok).toBe(false);
    if (!noItems.ok) expect(noItems.error).toBeInstanceOf(InvalidOrderRequestError);
    if (!noDeliveryAddress.ok) expect(noDeliveryAddress.error).toBeInstanceOf(InvalidOrderRequestError);
  });
});
