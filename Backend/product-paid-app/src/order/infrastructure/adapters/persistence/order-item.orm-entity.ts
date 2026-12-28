import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'order_item' })
export class OrderItemOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'order_id', type: 'uuid' })
  orderId!: string;

  @Column({ name: 'product_id', type: 'uuid' })
  productId!: string;

  @Column({ type: 'integer' })
  quantity!: number;

  @Column({ name: 'unit_price_at_purchase_cop', type: 'bigint' })
  unitPriceAtPurchaseCop!: string;

  @Column({ name: 'total_price_cop', type: 'bigint' })
  totalPriceCop!: string;

  @Column({ name: 'created_at', type: 'timestamp' })
  createdAt!: Date;
}
