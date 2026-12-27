import { Inject, Injectable } from '@nestjs/common';
import { failure, success, type Result } from '../../../shared/application/result';
import { ProductRepositoryError } from '../errors/product.errors';
import { PRODUCT_REPOSITORY } from '../ports/product-repository.port';
import type { ProductRepositoryPort } from '../ports/product-repository.port';
import type { ProductEntity } from '../../domain/entities/product.entity';

@Injectable()
export class GetProductsUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepositoryPort) {}

  async execute(): Promise<Result<ProductEntity[], ProductRepositoryError>> {
    try {
      return success(await this.products.findAll());
    } catch {
      return failure(new ProductRepositoryError());
    }
  }
}
