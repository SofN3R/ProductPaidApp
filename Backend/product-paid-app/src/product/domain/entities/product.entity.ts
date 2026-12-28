import { MoneyCop, UUID } from '../../../shared/domain/vo/primitives.vo';
import {
  ImageUrl,
  ProductBrand,
  ProductDescription,
  ProductName,
  StockQuantity,
} from '../vo/product.vo';

export class ProductEntity {
  constructor(
    readonly id: UUID,
    readonly categoryId: UUID,
    readonly name: ProductName,
    readonly brand: ProductBrand,
    readonly description: ProductDescription,
    readonly imageUrl: ImageUrl | null,
    readonly unitPriceCop: MoneyCop,
    readonly stockQuantity: StockQuantity,
    readonly isActive: boolean,
  ) {
    if (typeof isActive !== 'boolean') throw new Error('Product isActive must be a boolean');
  }

  toPrimitives() {
    return {
      id: this.id.value, categoryId: this.categoryId.value, name: this.name.value,
      brand: this.brand.value, description: this.description.value, imageUrl: this.imageUrl?.value ?? null,
      unitPriceCop: this.unitPriceCop.value, stockQuantity: this.stockQuantity.value, isActive: this.isActive,
    };
  }
}
