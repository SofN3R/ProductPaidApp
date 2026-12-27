import { Module } from '@nestjs/common';
import { PRODUCT_REPOSITORY } from '../../application/ports/product-repository.port';
import { GetProductByIdUseCase } from '../../application/usecases/get-product-by-id.usecase';
import { GetProductsUseCase } from '../../application/usecases/get-products.usecase';
import { InMemoryProductRepository } from './in-memory-product.repository';
import { ProductController } from './product.controller';

@Module({
  controllers: [ProductController],
  providers: [
    InMemoryProductRepository,
    { provide: PRODUCT_REPOSITORY, useExisting: InMemoryProductRepository },
    GetProductsUseCase,
    GetProductByIdUseCase,
  ],
})
export class ProductModule {}
