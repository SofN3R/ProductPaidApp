export class InvalidOrderRequestError extends Error {
  readonly code = 'INVALID_ORDER_REQUEST';
  constructor(message: string) {
    super(message);
    this.name = InvalidOrderRequestError.name;
  }
}

export class InsufficientStockError extends Error {
  readonly code = 'INSUFFICIENT_STOCK';
  constructor(
    readonly productId: string,
    readonly available: number,
    readonly requested: number,
  ) {
    super(`Insufficient stock for product ${productId}`);
    this.name = InsufficientStockError.name;
  }
}

export class OrderRepositoryError extends Error {
  readonly code = 'ORDER_REPOSITORY_ERROR';
  constructor() {
    super('Unable to create the order');
    this.name = OrderRepositoryError.name;
  }
}
