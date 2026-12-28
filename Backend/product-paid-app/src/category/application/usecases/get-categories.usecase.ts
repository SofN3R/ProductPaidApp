import { Inject, Injectable } from '@nestjs/common';
import { failure, success, type Result } from '../../../shared/application/result';
import type { CategoryEntity } from '../../domain/entities/category.entity';
import { CategoryRepositoryError } from '../errors/category.errors';
import { CATEGORY_REPOSITORY } from '../ports/category-repository.port';
import type { CategoryRepositoryPort } from '../ports/category-repository.port';

@Injectable()
export class GetCategoriesUseCase {
  constructor(@Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepositoryPort) {}

  async execute(): Promise<Result<CategoryEntity[], CategoryRepositoryError>> {
    try {
      return success(await this.categories.findAll());
    } catch {
      return failure(new CategoryRepositoryError());
    }
  }
}
