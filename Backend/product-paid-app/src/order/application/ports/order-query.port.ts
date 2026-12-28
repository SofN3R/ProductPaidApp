import type { UUID } from '../../../shared/domain/vo/primitives.vo';

export const ORDER_QUERY_PORT = Symbol('ORDER_QUERY_PORT');

/** Readable by anyone who knows the order id: keep customer, delivery and card data out. */
export interface OrderSummary {
  id: string;
  status: string;
  items: Array<{ productId: string; quantity: number }>;
  itemsSubtotalCop: number;
  baseFeeCop: number;
  deliveryFeeCop: number;
  totalAmountCop: number;
  lastPayment: { id: string; status: string } | null;
}

export interface OrderQueryPort {
  findById(id: UUID): Promise<OrderSummary | null>;
}
