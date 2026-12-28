import { jest } from '@jest/globals';
import { ProductRepositoryError } from '../errors/product.errors';
import type { ProductRepositoryPort } from '../ports/product-repository.port';
import { GetProductsUseCase } from './get-products.usecase';

describe('GetProductsUseCase', () => {
  let repository: jest.Mocked<ProductRepositoryPort>;
  let useCase: GetProductsUseCase;

  beforeEach(() => {
    repository = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findByIds: jest.fn(),
    };
    useCase = new GetProductsUseCase(repository);
  });

  it('returns products when the repository succeeds', async () => {
    repository.findAll.mockResolvedValue([]);
    await expect(useCase.execute()).resolves.toEqual({ ok: true, value: [] });
  });

  it('converts a repository exception into a typed failure', async () => {
    repository.findAll.mockRejectedValue(new Error('database unavailable'));
    const result = await useCase.execute();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBeInstanceOf(ProductRepositoryError);
  });
});
