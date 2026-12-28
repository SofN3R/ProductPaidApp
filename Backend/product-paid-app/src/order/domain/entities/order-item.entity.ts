import { MoneyCop, UUID } from '../../../shared/domain/vo/primitives.vo';

export class OrderItemEntity {
  constructor(
    readonly productId: UUID,
    readonly quantity: number,
    readonly unitPriceAtPurchaseCop: MoneyCop,
  ) {
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      throw new Error('Order item quantity must be a positive integer');
    }
  }

  get totalPriceCop(): MoneyCop {
    const total = BigInt(this.quantity) * BigInt(this.unitPriceAtPurchaseCop.value);
    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error('Order item total exceeds the safe amount limit');
    }
    return new MoneyCop(Number(total));
  }
}
