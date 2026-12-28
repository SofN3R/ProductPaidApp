import { MoneyCop, UUID } from '../../../shared/domain/vo/primitives.vo';
import { OrderEntity, ORDER_BASE_FEE_COP } from './order.entity';
import { OrderItemEntity } from './order-item.entity';

describe('OrderItemEntity', () => {
  const productId = new UUID('6c73c8ad-f87e-4bb1-9996-753b589cbb72');

  it('calculates the line total from quantity and purchase price', () => {
    const item = new OrderItemEntity(productId, 3, new MoneyCop(10000));
    expect(item.totalPriceCop.value).toBe(30000);
  });

  it.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid quantity %s',
    (quantity) => expect(() => new OrderItemEntity(productId, quantity, new MoneyCop(1))).toThrow(
      'Order item quantity must be a positive integer',
    ),
  );

  it('rejects a line total above the safe integer limit', () => {
    const item = new OrderItemEntity(productId, 2, new MoneyCop(Number.MAX_SAFE_INTEGER));
    expect(() => item.totalPriceCop).toThrow('Order item total exceeds the safe amount limit');
  });
});

describe('OrderEntity', () => {
  const item = new OrderItemEntity(
    new UUID('6c73c8ad-f87e-4bb1-9996-753b589cbb72'),
    2,
    new MoneyCop(10000),
  );

  it('calculates subtotal and total including base and delivery fees', () => {
    const order = new OrderEntity([item], new MoneyCop(8000));
    expect(order.baseFeeCop.value).toBe(ORDER_BASE_FEE_COP);
    expect(order.itemsSubtotalCop.value).toBe(20000);
    expect(order.totalAmountCop.value).toBe(33000);
  });

  it('requires at least one item', () => {
    expect(() => new OrderEntity([], new MoneyCop(8000))).toThrow(
      'An order must contain at least one item',
    );
  });

  it('rejects an order total above the safe integer limit', () => {
    const largeItem = new OrderItemEntity(
      new UUID('6c73c8ad-f87e-4bb1-9996-753b589cbb72'),
      1,
      new MoneyCop(Number.MAX_SAFE_INTEGER),
    );
    expect(() => new OrderEntity([largeItem], new MoneyCop(1)).totalAmountCop).toThrow(
      'Order total exceeds the safe amount limit',
    );
  });
});
