import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'orders' })
export class OrderOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'customer_id', type: 'uuid' })
  customerId!: string;

  @Column({ name: 'order_number', type: 'varchar', length: 50, unique: true })
  orderNumber!: string;

  @Column({ type: 'varchar', length: 50 })
  status!: string;

  @Column({ name: 'items_subtotal_cop', type: 'bigint' })
  itemsSubtotalCop!: string;

  @Column({ name: 'base_fee_cop', type: 'bigint' })
  baseFeeCop!: string;

  @Column({ name: 'delivery_fee_cop', type: 'bigint' })
  deliveryFeeCop!: string;

  @Column({ name: 'total_amount_cop', type: 'bigint' })
  totalAmountCop!: string;

  @Column({ name: 'created_at', type: 'timestamp' })
  createdAt!: Date;
}
