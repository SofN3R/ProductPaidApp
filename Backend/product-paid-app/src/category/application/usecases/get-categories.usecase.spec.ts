import { jest } from '@jest/globals';
import { CategoryRepositoryError } from '../errors/category.errors';
import type { CategoryRepositoryPort } from '../ports/category-repository.port';
import { GetCategoriesUseCase } from './get-categories.usecase';

describe('GetCategoriesUseCase', () => {
  const repository: jest.Mocked<CategoryRepositoryPort> = { findAll: jest.fn() };
  const useCase = new GetCategoriesUseCase(repository);

  it('returns the categories of the repository', async () => {
    repository.findAll.mockResolvedValue([]);
    await expect(useCase.execute()).resolves.toEqual({ ok: true, value: [] });
  });

  it('converts a repository exception into a typed failure', async () => {
    repository.findAll.mockRejectedValue(new Error('database unavailable'));
    const result = await useCase.execute();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBeInstanceOf(CategoryRepositoryError);
  });
});
