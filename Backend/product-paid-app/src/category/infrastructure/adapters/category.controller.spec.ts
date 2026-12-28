import { InternalServerErrorException } from '@nestjs/common';
import { failure, success } from '../../../shared/application/result';
import { UUID } from '../../../shared/domain/vo/primitives.vo';
import { CategoryRepositoryError } from '../../application/errors/category.errors';
import type { GetCategoriesUseCase } from '../../application/usecases/get-categories.usecase';
import { CategoryEntity } from '../../domain/entities/category.entity';
import { CategoryController } from './category.controller';

const makeController = (result: Awaited<ReturnType<GetCategoriesUseCase['execute']>>) =>
  new CategoryController({ execute: async () => result } as unknown as GetCategoriesUseCase);

describe('CategoryController', () => {
  it('serializes the categories', async () => {
    const category = new CategoryEntity(new UUID('4d9b534a-cf12-40b7-8c17-22e82753a4ac'), 'Clothing', 'COD-01');
    await expect(makeController(success([category])).findAll()).resolves.toEqual([category.toPrimitives()]);
  });

  it('maps a repository failure to HTTP 500', async () => {
    await expect(makeController(failure(new CategoryRepositoryError())).findAll()).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});
