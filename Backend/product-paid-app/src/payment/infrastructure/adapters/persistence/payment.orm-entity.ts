import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'payment' })
export class PaymentOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'order_id', type: 'uuid' })
  orderId!: string;

  @Column({ name: 'transaction_number', type: 'varchar', length: 100, unique: true })
  transactionNumber!: string;

  @Column({ name: 'external_transaction_number', type: 'varchar', length: 100, unique: true, nullable: true })
  externalTransactionNumber!: string | null;

  @Column({ type: 'varchar', length: 50 })
  status!: string;

  @Column({ name: 'payment_method_type', type: 'varchar', length: 50 })
  paymentMethodType!: string;

  @Column({ name: 'card_brand', type: 'varchar', length: 50, nullable: true })
  cardBrand!: string | null;

  @Column({ name: 'card_last_digits', type: 'varchar', length: 4, nullable: true })
  cardLastDigits!: string | null;

  @Column({ type: 'integer' })
  installments!: number;

  @Column({ name: 'amount_cop', type: 'bigint' })
  amountCop!: string;

  @Column({ name: 'provider_status_message', type: 'varchar', length: 255, nullable: true })
  providerStatusMessage!: string | null;

  @Column({ name: 'created_at', type: 'timestamp' })
  createdAt!: Date;

  @Column({ name: 'updated_at', type: 'timestamp', nullable: true })
  updatedAt!: Date | null;

  @Column({ name: 'approved_at', type: 'timestamp', nullable: true })
  approvedAt!: Date | null;
}
