import { Inject, Injectable } from '@nestjs/common';
import { failure, success, type Result } from '../../../shared/application/result';
import { UUID } from '../../../shared/domain/vo/primitives.vo';
import { InvalidOrderRequestError, OrderNotFoundError, OrderRepositoryError } from '../errors/order.errors';
import { ORDER_QUERY_PORT } from '../ports/order-query.port';
import type { OrderQueryPort, OrderSummary } from '../ports/order-query.port';

export type GetOrderError = InvalidOrderRequestError | OrderNotFoundError | OrderRepositoryError;

@Injectable()
export class GetOrderUseCase {
  constructor(@Inject(ORDER_QUERY_PORT) private readonly orders: OrderQueryPort) {}

  async execute(id: string): Promise<Result<OrderSummary, GetOrderError>> {
    let orderId: UUID;
    try {
      orderId = new UUID(id);
    } catch {
      return failure(new InvalidOrderRequestError('Order id must be a UUID'));
    }

    try {
      const order = await this.orders.findById(orderId);
      return order ? success(order) : failure(new OrderNotFoundError());
    } catch {
      return failure(new OrderRepositoryError('Unable to get the order'));
    }
  }
}
