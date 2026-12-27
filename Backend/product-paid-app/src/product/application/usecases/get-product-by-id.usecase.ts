import { Inject, Injectable } from '@nestjs/common';
import { UUID } from '../../../shared/domain/vo/primitives.vo';
import { PRODUCT_REPOSITORY } from '../ports/product-repository.port';
import type { ProductRepositoryPort } from '../ports/product-repository.port';

@Injectable()
export class GetProductByIdUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepositoryPort) {}
  execute(id: string) { return this.products.findById(new UUID(id)); }
}

