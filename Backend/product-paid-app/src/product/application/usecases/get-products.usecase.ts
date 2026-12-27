import { Inject, Injectable } from '@nestjs/common';
import { PRODUCT_REPOSITORY } from '../ports/product-repository.port';
import type { ProductRepositoryPort } from '../ports/product-repository.port';

@Injectable()
export class GetProductsUseCase {
  constructor(@Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepositoryPort) {}
  execute() { return this.products.findAll(); }
}

