import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CATEGORY_REPOSITORY } from '../../application/ports/category-repository.port';
import { GetCategoriesUseCase } from '../../application/usecases/get-categories.usecase';
import { CategoryController } from './category.controller';
import { CategoryOrmEntity } from './persistence/category.orm-entity';
import { PostgresCategoryRepository } from './persistence/postgres-category.repository';

@Module({
  imports: [TypeOrmModule.forFeature([CategoryOrmEntity])],
  controllers: [CategoryController],
  providers: [{ provide: CATEGORY_REPOSITORY, useClass: PostgresCategoryRepository }, GetCategoriesUseCase],
})
export class CategoryModule {}
