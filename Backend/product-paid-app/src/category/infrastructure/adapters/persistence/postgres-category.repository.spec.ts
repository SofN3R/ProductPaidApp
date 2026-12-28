import { jest } from '@jest/globals';
import type { Repository } from 'typeorm';
import type { CategoryOrmEntity } from './category.orm-entity';
import { PostgresCategoryRepository } from './postgres-category.repository';

describe('PostgresCategoryRepository', () => {
  it('returns the categories in name order as domain entities', async () => {
    const row = { id: '4d9b534a-cf12-40b7-8c17-22e82753a4ac', name: 'Clothing', code: 'COD-01' };
    const find = jest.fn(async () => [row]);
    const repository = new PostgresCategoryRepository({ find } as unknown as Repository<CategoryOrmEntity>);

    const categories = await repository.findAll();

    expect(find).toHaveBeenCalledWith({ order: { name: 'ASC' } });
    expect(categories.map((category) => category.toPrimitives())).toEqual([row]);
  });
});
