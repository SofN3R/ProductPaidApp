import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PRODUCT_REPOSITORY } from '../../application/ports/product-repository.port';
import { GetProductByIdUseCase } from '../../application/usecases/get-product-by-id.usecase';
import { GetProductsUseCase } from '../../application/usecases/get-products.usecase';
import { ProductController } from './product.controller';
import { PostgresProductRepository } from './persistence/postgres-product.repository';
import { ProductOrmEntity } from './persistence/product.orm-entity';

@Module({
  imports: [TypeOrmModule.forFeature([ProductOrmEntity])],
  controllers: [ProductController],
  providers: [
    PostgresProductRepository,
    { provide: PRODUCT_REPOSITORY, useExisting: PostgresProductRepository },
    GetProductsUseCase,
    GetProductByIdUseCase,
  ],
  exports: [PRODUCT_REPOSITORY],
})
export class ProductModule {}
