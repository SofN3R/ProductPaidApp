export class InvalidProductIdError extends Error {
  readonly code = 'INVALID_PRODUCT_ID';
  constructor() {
    super('Product id must be a valid UUID');
    this.name = InvalidProductIdError.name;
  }
}

export class ProductNotFoundError extends Error {
  readonly code = 'PRODUCT_NOT_FOUND';
  constructor(readonly productId: string) {
    super('Product not found');
    this.name = ProductNotFoundError.name;
  }
}

export class ProductRepositoryError extends Error {
  readonly code = 'PRODUCT_REPOSITORY_ERROR';
  constructor() {
    super('Unable to retrieve products');
    this.name = ProductRepositoryError.name;
  }
}
