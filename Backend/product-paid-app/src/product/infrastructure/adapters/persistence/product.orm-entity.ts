import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'product' })
export class ProductOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @Column({ name: 'category_id', type: 'uuid' })
  categoryId!: string;

  @Column({ type: 'varchar' })
  name!: string;

  @Column({ type: 'varchar' })
  brand!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ name: 'image_url', type: 'varchar' })
  imageUrl!: string;

  // PostgreSQL BIGINT values are returned as strings by the driver to avoid precision loss.
  @Column({ name: 'unit_price_cop', type: 'bigint' })
  unitPriceCop!: string;

  @Column({ name: 'stock_quantity', type: 'integer' })
  stockQuantity!: number;

  @Column({ name: 'is_active', type: 'boolean' })
  isActive!: boolean;
}
