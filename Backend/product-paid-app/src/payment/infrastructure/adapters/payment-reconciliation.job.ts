import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { ReconcilePendingPaymentsUseCase } from '../../application/usecases/reconcile-pending-payments.usecase';

@Injectable()
export class PaymentReconciliationJob {
  private readonly logger = new Logger(PaymentReconciliationJob.name);

  constructor(private readonly reconcile: ReconcilePendingPaymentsUseCase) {}

  @Interval(60_000)
  async run(): Promise<void> {
    const result = await this.reconcile.execute();
    if (!result.ok) this.logger.error('Unable to reconcile every pending payment');
  }
}
