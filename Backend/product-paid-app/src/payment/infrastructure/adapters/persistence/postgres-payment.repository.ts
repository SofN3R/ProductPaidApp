import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, LessThan, MoreThanOrEqual, type EntityManager } from 'typeorm';
import { failure, success, type Result } from '../../../../shared/application/result';
import { MoneyCop, UUID } from '../../../../shared/domain/vo/primitives.vo';
import { CustomerOrmEntity } from '../../../../order/infrastructure/adapters/persistence/customer.orm-entity';
import { OrderItemOrmEntity } from '../../../../order/infrastructure/adapters/persistence/order-item.orm-entity';
import { OrderOrmEntity } from '../../../../order/infrastructure/adapters/persistence/order.orm-entity';
import { ProductOrmEntity } from '../../../../product/infrastructure/adapters/persistence/product.orm-entity';
import {
  OrderAlreadyPaidError,
  OrderNotFoundError,
  PaymentError,
  PaymentInProgressError,
  StockUnavailableError,
} from '../../../application/errors/payment.errors';
import type { ProviderTransaction } from '../../../application/ports/payment-gateway.port';
import type {
  PaymentRepositoryPort,
  StartedPayment,
  StartPaymentData,
  StartPaymentError,
} from '../../../application/ports/payment-repository.port';
import { PaymentEntity, type PaymentStatus } from '../../../domain/entities/payment.entity';
import { PaymentOrmEntity } from './payment.orm-entity';

const MAX_MESSAGE_LENGTH = 255;

@Injectable()
export class PostgresPaymentRepository implements PaymentRepositoryPort {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async start(data: StartPaymentData): Promise<Result<StartedPayment, StartPaymentError>> {
    try {
      return success(await this.dataSource.transaction((manager) => this.startWithin(manager, data)));
    } catch (error) {
      // Throwing is what makes TypeORM roll back, so business failures become a Result out here.
      if (error instanceof PaymentError) return failure(error as StartPaymentError);
      throw error;
    }
  }

  applyTransaction(id: UUID, transaction: ProviderTransaction): Promise<PaymentEntity> {
    return this.dataSource.transaction(async (manager) => {
      const payments = manager.getRepository(PaymentOrmEntity);
      const row = await payments.findOneOrFail({
        where: { id: id.value },
        lock: { mode: 'pessimistic_write' },
      });
      if (row.status !== 'PENDING') return this.toDomain(row);

      const now = new Date();
      row.status = transaction.status;
      row.externalTransactionNumber = transaction.externalTransactionNumber ?? row.externalTransactionNumber;
      row.cardBrand = transaction.cardBrand ?? row.cardBrand;
      row.cardLastDigits = transaction.cardLastDigits ?? row.cardLastDigits;
      row.providerStatusMessage = transaction.statusMessage?.slice(0, MAX_MESSAGE_LENGTH) ?? null;
      row.updatedAt = now;

      if (transaction.status === 'APPROVED') {
        row.approvedAt = now;
        await manager.getRepository(OrderOrmEntity).update({ id: row.orderId }, { status: 'PAID' });
      } else if (transaction.status !== 'PENDING') {
        await this.releaseStock(manager, row.orderId);
      }
      return this.toDomain(await payments.save(row));
    });
  }

  async findById(id: UUID): Promise<PaymentEntity | null> {
    const row = await this.dataSource.getRepository(PaymentOrmEntity).findOne({ where: { id: id.value } });
    return row ? this.toDomain(row) : null;
  }

  async findPendingCreatedBefore(date: Date, limit: number): Promise<PaymentEntity[]> {
    const rows = await this.dataSource.getRepository(PaymentOrmEntity).find({
      where: { status: 'PENDING', createdAt: LessThan(date) },
      order: { createdAt: 'ASC' },
      take: limit,
    });
    return rows.map((row) => this.toDomain(row));
  }

  private async startWithin(manager: EntityManager, data: StartPaymentData): Promise<StartedPayment> {
    // Locking the order makes a double click wait here and then find the first payment.
    const order = await manager.getRepository(OrderOrmEntity).findOne({
      where: { id: data.orderId.value },
      lock: { mode: 'pessimistic_write' },
    });
    if (!order) throw new OrderNotFoundError();
    if (order.status === 'PAID') throw new OrderAlreadyPaidError();

    const payments = manager.getRepository(PaymentOrmEntity);
    const inProgress = await payments.findOne({ where: { orderId: order.id, status: 'PENDING' } });
    if (inProgress) throw new PaymentInProgressError(inProgress.id);

    await this.reserveStock(manager, order.id);
    const customer = await manager.getRepository(CustomerOrmEntity).findOneOrFail({
      where: { id: order.customerId },
    });
    const row = await payments.save(
      payments.create({
        orderId: order.id,
        transactionNumber: data.transactionNumber,
        externalTransactionNumber: null,
        status: 'PENDING',
        paymentMethodType: 'CARD',
        cardBrand: null,
        cardLastDigits: null,
        installments: data.installments,
        amountCop: order.totalAmountCop,
        providerStatusMessage: null,
        createdAt: new Date(),
        updatedAt: null,
        approvedAt: null,
      }),
    );
    return { payment: this.toDomain(row), customerEmail: customer.email };
  }

  private async reserveStock(manager: EntityManager, orderId: string): Promise<void> {
    for (const { productId, quantity } of await this.itemsOf(manager, orderId)) {
      // Check and subtraction are a single UPDATE, so two buyers cannot take the same unit.
      const { affected } = await manager
        .getRepository(ProductOrmEntity)
        .decrement(
          { id: productId, isActive: true, stockQuantity: MoreThanOrEqual(quantity) },
          'stockQuantity',
          quantity,
        );
      if (affected !== 1) throw new StockUnavailableError(productId);
    }
  }

  private async releaseStock(manager: EntityManager, orderId: string): Promise<void> {
    for (const { productId, quantity } of await this.itemsOf(manager, orderId)) {
      await manager.getRepository(ProductOrmEntity).increment({ id: productId }, 'stockQuantity', quantity);
    }
  }

  /** Always in the same order, so concurrent payments lock products without deadlocking. */
  private itemsOf(manager: EntityManager, orderId: string): Promise<OrderItemOrmEntity[]> {
    return manager.getRepository(OrderItemOrmEntity).find({ where: { orderId }, order: { productId: 'ASC' } });
  }

  private toDomain(row: PaymentOrmEntity): PaymentEntity {
    return new PaymentEntity({
      id: new UUID(row.id),
      orderId: new UUID(row.orderId),
      transactionNumber: row.transactionNumber,
      externalTransactionNumber: row.externalTransactionNumber,
      status: row.status as PaymentStatus,
      amountCop: new MoneyCop(Number(row.amountCop)),
      installments: row.installments,
      cardBrand: row.cardBrand,
      cardLastDigits: row.cardLastDigits,
      providerStatusMessage: row.providerStatusMessage,
      createdAt: row.createdAt,
      approvedAt: row.approvedAt,
    });
  }
}
