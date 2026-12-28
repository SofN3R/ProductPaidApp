import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductModule } from '../../../product/infrastructure/adapters/product.module';
import { CreateOrderUseCase } from '../../application/usecases/create-order.usecase';
import { ORDER_CREATION_PORT } from '../../application/ports/order-creation.port';
import { OrderController } from './order.controller';
import { CustomerOrmEntity } from './persistence/customer.orm-entity';
import { DeliveryOrmEntity } from './persistence/delivery.orm-entity';
import { OrderItemOrmEntity } from './persistence/order-item.orm-entity';
import { OrderOrmEntity } from './persistence/order.orm-entity';
import { PostgresOrderRepository } from './persistence/postgres-order.repository';

@Module({
  imports: [
    ProductModule,
    TypeOrmModule.forFeature([
      CustomerOrmEntity,
      OrderOrmEntity,
      OrderItemOrmEntity,
      DeliveryOrmEntity,
    ]),
  ],
  controllers: [OrderController],
  providers: [
    PostgresOrderRepository,
    { provide: ORDER_CREATION_PORT, useExisting: PostgresOrderRepository },
    CreateOrderUseCase,
  ],
})
export class OrderModule {}
