import { Inject, Injectable } from '@nestjs/common';
import { UUID } from '../../../shared/domain/vo/primitives.vo';
import { andThenAsync, failure, success, type Result } from '../../../shared/application/result';
import { InvalidProductIdError, ProductNotFoundError, ProductRepositoryError } from '../errors/product.errors';
import { PRODUCT_REPOSITORY } from '../ports/product-repository.port';
import type { ProductRepositoryPort } from '../ports/product-repository.port';
import type { ProductEntity } from '../../domain/entities/product.entity';

@Injectable()
export class GetProductByIdUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepositoryPort) {}

  async execute(
    id: string,
  ): Promise<Result<ProductEntity, InvalidProductIdError | ProductNotFoundError | ProductRepositoryError>> {
    let productId: UUID;
    try {
      productId = new UUID(id);
    } catch {
      return failure(new InvalidProductIdError());
    }

    return andThenAsync(success(productId), async (validId): Promise<Result<ProductEntity, ProductNotFoundError | ProductRepositoryError>> => {
      try {
        const product = await this.products.findById(validId);
        return product ? success(product) : failure(new ProductNotFoundError(id));
      } catch {
        return failure(new ProductRepositoryError());
      }
    });
  }
}

