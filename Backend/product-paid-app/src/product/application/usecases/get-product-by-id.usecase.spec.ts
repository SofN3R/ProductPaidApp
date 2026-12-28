import { jest } from '@jest/globals';
import { MoneyCop, UUID } from '../../../shared/domain/vo/primitives.vo';
import { ProductEntity } from '../../domain/entities/product.entity';
import {
  ImageUrl,
  ProductBrand,
  ProductDescription,
  ProductName,
  StockQuantity,
} from '../../domain/vo/product.vo';
import {
  InvalidProductIdError,
  ProductNotFoundError,
  ProductRepositoryError,
} from '../errors/product.errors';
import type { ProductRepositoryPort } from '../ports/product-repository.port';
import { GetProductByIdUseCase } from './get-product-by-id.usecase';

const product = new ProductEntity(
  new UUID('6c73c8ad-f87e-4bb1-9996-753b589cbb72'),
  new UUID('de125890-f63d-4cd0-9e3a-e2c663f992ae'),
  new ProductName('Wireless Headphones'),
  new ProductBrand('Acme'),
  new ProductDescription('Bluetooth headphones'),
  new ImageUrl('https://example.com/headphones.jpg'),
  new MoneyCop(189900),
  new StockQuantity(12),
  true,
);
const id = '6c73c8ad-f87e-4bb1-9996-753b589cbb72';

describe('GetProductByIdUseCase', () => {
  let repository: jest.Mocked<ProductRepositoryPort>;
  let useCase: GetProductByIdUseCase;

  beforeEach(() => {
    repository = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findByIds: jest.fn(),
    };
    useCase = new GetProductByIdUseCase(repository);
  });

  it('returns the product when it exists', async () => {
    repository.findById.mockResolvedValue(product);
    const result = await useCase.execute(id);
    expect(result).toEqual({ ok: true, value: product });
    expect(repository.findById).toHaveBeenCalledWith(new UUID(id));
  });

  it('returns an invalid-id failure without querying the repository', async () => {
    const result = await useCase.execute('bad-id');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBeInstanceOf(InvalidProductIdError);
    expect(repository.findById).not.toHaveBeenCalled();
  });

  it('returns a not-found failure when the repository has no matching product', async () => {
    repository.findById.mockResolvedValue(null);
    const result = await useCase.execute(id);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBeInstanceOf(ProductNotFoundError);
      expect((result.error as ProductNotFoundError).productId).toBe(id);
    }
  });

  it('converts repository exceptions into a typed failure', async () => {
    repository.findById.mockRejectedValue(new Error('database unavailable'));
    const result = await useCase.execute(id);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBeInstanceOf(ProductRepositoryError);
  });
});
