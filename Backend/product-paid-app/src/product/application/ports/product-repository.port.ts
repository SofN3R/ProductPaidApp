import { ProductEntity } from '../../domain/entities/product.entity';
import { UUID } from '../../../shared/domain/vo/primitives.vo';

export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');

export interface ProductRepositoryPort {
  findAll(): Promise<ProductEntity[]>;
  findById(id: UUID): Promise<ProductEntity | null>;
  findByIds(ids: UUID[]): Promise<ProductEntity[]>;
}
