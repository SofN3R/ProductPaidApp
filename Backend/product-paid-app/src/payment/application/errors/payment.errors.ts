/** Expected failures of the payment flow. The controller maps each code to an HTTP status. */
export abstract class PaymentError extends Error {
  abstract readonly code: string;
}

export class InvalidPaymentRequestError extends PaymentError {
  readonly code = 'INVALID_PAYMENT_REQUEST';
}

export class OrderNotFoundError extends PaymentError {
  readonly code = 'ORDER_NOT_FOUND';
  constructor() {
    super('Order not found');
  }
}

export class PaymentNotFoundError extends PaymentError {
  readonly code = 'PAYMENT_NOT_FOUND';
  constructor() {
    super('Payment not found');
  }
}

export class OrderAlreadyPaidError extends PaymentError {
  readonly code = 'ORDER_ALREADY_PAID';
  constructor() {
    super('The order has already been paid');
  }
}

export class PaymentInProgressError extends PaymentError {
  readonly code = 'PAYMENT_IN_PROGRESS';
  constructor(readonly paymentId: string) {
    super('The order already has a payment in progress');
  }
}

export class StockUnavailableError extends PaymentError {
  readonly code = 'STOCK_UNAVAILABLE';
  constructor(readonly productId: string) {
    super('A product of the order no longer has enough stock');
  }
}

export class PaymentRejectedError extends PaymentError {
  readonly code = 'PAYMENT_REJECTED';
  /** `fields` are the provider's names of the invalid inputs, e.g. `acceptance_token`. */
  constructor(readonly fields: string[]) {
    super('The payment provider rejected the payment data');
  }
}

export class PaymentProviderUnavailableError extends PaymentError {
  readonly code = 'PAYMENT_PROVIDER_UNAVAILABLE';
  constructor() {
    super('The payment provider is not available');
  }
}

export class PaymentRepositoryError extends PaymentError {
  readonly code = 'PAYMENT_REPOSITORY_ERROR';
  constructor() {
    super('Unable to process the payment');
  }
}
