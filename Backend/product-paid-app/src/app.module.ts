import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createObserveModule } from '@nestjs/observe';
import { CategoryModule } from './category/infrastructure/adapters/category.module';
import { ProductModule } from './product/infrastructure/adapters/product.module';
import { OrderModule } from './order/infrastructure/adapters/order.module';
import { PaymentModule } from './payment/infrastructure/adapters/payment.module';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'product-paid-app',
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USERNAME ?? 'postgres',
      password: process.env.DB_PASSWORD ?? '',
      database: process.env.DB_NAME ?? 'product_paid_app_db',
      autoLoadEntities: true,
      synchronize: false,
    }),
    CategoryModule,
    ProductModule,
    OrderModule,
    PaymentModule,
  ],
})
export class AppModule {}
