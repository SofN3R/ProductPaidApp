import type { CategoryEntity } from '../../domain/entities/category.entity';

export const CATEGORY_REPOSITORY = Symbol('CATEGORY_REPOSITORY');

export interface CategoryRepositoryPort {
  findAll(): Promise<CategoryEntity[]>;
}
