import { MoneyCop, UUID } from '../../../shared/domain/vo/primitives.vo';
import {
  ImageUrl,
  ProductBrand,
  ProductDescription,
  ProductName,
  StockQuantity,
} from '../vo/product.vo';
import { ProductEntity } from './product.entity';

const createProduct = (isActive = true) =>
  new ProductEntity(
    new UUID('6c73c8ad-f87e-4bb1-9996-753b589cbb72'),
    new UUID('de125890-f63d-4cd0-9e3a-e2c663f992ae'),
    new ProductName('Wireless Headphones'),
    new ProductBrand('Acme'),
    new ProductDescription('Bluetooth headphones'),
    new ImageUrl('https://example.com/headphones.jpg'),
    new MoneyCop(189900),
    new StockQuantity(12),
    isActive,
  );

describe('ProductEntity', () => {
  it('serializes its value objects to primitives', () => {
    expect(createProduct().toPrimitives()).toEqual({
      id: '6c73c8ad-f87e-4bb1-9996-753b589cbb72',
      categoryId: 'de125890-f63d-4cd0-9e3a-e2c663f992ae',
      name: 'Wireless Headphones',
      brand: 'Acme',
      description: 'Bluetooth headphones',
      imageUrl: 'https://example.com/headphones.jpg',
      unitPriceCop: 189900,
      stockQuantity: 12,
      isActive: true,
    });
  });

  it('allows an inactive product', () => {
    expect(createProduct(false).isActive).toBe(false);
  });

  it('rejects a non-boolean active flag', () => {
    expect(() => createProduct(null as unknown as boolean)).toThrow(
      'Product isActive must be a boolean',
    );
  });
});
