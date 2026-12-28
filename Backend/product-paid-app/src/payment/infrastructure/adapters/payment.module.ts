import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PAYMENT_GATEWAY } from '../../application/ports/payment-gateway.port';
import { PAYMENT_REPOSITORY } from '../../application/ports/payment-repository.port';
import { CreatePaymentUseCase } from '../../application/usecases/create-payment.usecase';
import { GetAcceptanceContractsUseCase } from '../../application/usecases/get-acceptance-contracts.usecase';
import { GetPaymentUseCase } from '../../application/usecases/get-payment.usecase';
import { GetTokenizationKeyUseCase } from '../../application/usecases/get-tokenization-key.usecase';
import { ReconcilePendingPaymentsUseCase } from '../../application/usecases/reconcile-pending-payments.usecase';
import { SyncPaymentUseCase } from '../../application/usecases/sync-payment.usecase';
import { loadPaymentProviderConfig, PAYMENT_PROVIDER_CONFIG } from '../config/payment-provider.config';
import { HttpPaymentGateway } from './gateway/http-payment.gateway';
import { PaymentReconciliationJob } from './payment-reconciliation.job';
import { PaymentController } from './payment.controller';
import { PaymentOrmEntity } from './persistence/payment.orm-entity';
import { PostgresPaymentRepository } from './persistence/postgres-payment.repository';

@Module({
  imports: [TypeOrmModule.forFeature([PaymentOrmEntity]), ScheduleModule.forRoot()],
  controllers: [PaymentController],
  providers: [
    { provide: PAYMENT_PROVIDER_CONFIG, useFactory: () => loadPaymentProviderConfig() },
    { provide: PAYMENT_GATEWAY, useClass: HttpPaymentGateway },
    { provide: PAYMENT_REPOSITORY, useClass: PostgresPaymentRepository },
    CreatePaymentUseCase,
    GetPaymentUseCase,
    GetAcceptanceContractsUseCase,
    GetTokenizationKeyUseCase,
    SyncPaymentUseCase,
    ReconcilePendingPaymentsUseCase,
    PaymentReconciliationJob,
  ],
})
export class PaymentModule {}
