import { MoneyCop } from '../../../shared/domain/vo/primitives.vo';
import { OrderItemEntity } from './order-item.entity';

export const ORDER_BASE_FEE_COP = 5_000;

export class OrderEntity {
  constructor(
    readonly items: OrderItemEntity[],
    readonly deliveryFeeCop: MoneyCop,
    readonly baseFeeCop: MoneyCop = new MoneyCop(ORDER_BASE_FEE_COP),
  ) {
    if (items.length === 0) throw new Error('An order must contain at least one item');
  }

  get itemsSubtotalCop(): MoneyCop {
    const subtotal = this.items.reduce(
      (sum, item) => sum + BigInt(item.totalPriceCop.value),
      0n,
    );
    if (subtotal > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error('Order subtotal exceeds the safe amount limit');
    }
    return new MoneyCop(Number(subtotal));
  }

  get totalAmountCop(): MoneyCop {
    const total =
      BigInt(this.itemsSubtotalCop.value) +
      BigInt(this.baseFeeCop.value) +
      BigInt(this.deliveryFeeCop.value);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error('Order total exceeds the safe amount limit');
    }
    return new MoneyCop(Number(total));
  }
}
