export class ProductName {
  constructor(readonly value: string) {
    if (!value.trim()) {
      throw new Error('Product name is required');
    }
  }
}

export class ProductBrand {
  constructor(readonly value: string) {
    if (!value.trim()) {
      throw new Error('Product brand is required');
    }
  }
}

export class ProductDescription {
  constructor(readonly value: string) {
    if (!value.trim()) {
      throw new Error('Product description is required');
    }
  }
}

export class ImageUrl {
  constructor(readonly value: string) {
    try {
      const url = new URL(value);

      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error();
      }
    } catch {
      throw new Error('Image URL must be a valid HTTP(S) URL');
    }
  }
}

export class StockQuantity {
  constructor(readonly value: number) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new Error('Stock must be a non-negative integer');
    }
  }
}