import {
  ImageUrl,
  ProductBrand,
  ProductDescription,
  ProductName,
  StockQuantity,
} from './product.vo';

describe('Product value objects', () => {
  it('accepts product text values', () => {
    expect(new ProductName('Headphones').value).toBe('Headphones');
    expect(new ProductBrand('Acme').value).toBe('Acme');
    expect(new ProductDescription('Bluetooth headphones').value).toBe('Bluetooth headphones');
  });

  it.each([
    ['name', () => new ProductName('  ')],
    ['brand', () => new ProductBrand('')],
    ['description', () => new ProductDescription('  ')],
  ])('rejects an empty product %s', (_field, createValue) => {
    expect(createValue).toThrow();
  });

  it('accepts HTTP and HTTPS image URLs', () => {
    expect(new ImageUrl('https://example.com/image.png').value).toBe(
      'https://example.com/image.png',
    );
    expect(new ImageUrl('http://example.com/image.png').value).toBe(
      'http://example.com/image.png',
    );
  });

  it.each(['not-a-url', 'ftp://example.com/image.png'])(
    'rejects an unsupported image URL %s',
    (value) => expect(() => new ImageUrl(value)).toThrow(
      'Image URL must be a valid HTTP(S) URL',
    ),
  );

  it('accepts zero and positive stock quantities', () => {
    expect(new StockQuantity(0).value).toBe(0);
    expect(new StockQuantity(7).value).toBe(7);
  });

  it.each([-1, 1.25, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid stock quantity %s',
    (value) => expect(() => new StockQuantity(value)).toThrow(
      'Stock must be a non-negative integer',
    ),
  );
});
