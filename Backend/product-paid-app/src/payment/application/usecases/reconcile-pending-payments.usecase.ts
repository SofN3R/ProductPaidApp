import { Inject, Injectable } from '@nestjs/common';
import { failure, success, type Result } from '../../../shared/application/result';
import { PaymentRepositoryError } from '../errors/payment.errors';
import { PAYMENT_REPOSITORY } from '../ports/payment-repository.port';
import type { PaymentRepositoryPort } from '../ports/payment-repository.port';
import { SyncPaymentUseCase } from './sync-payment.usecase';

const MIN_AGE_MS = 60 * 1000;
const BATCH_SIZE = 20;

/** Settles payments whose customer left before the final status arrived. */
@Injectable()
export class ReconcilePendingPaymentsUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepositoryPort,
    private readonly syncPayment: SyncPaymentUseCase,
  ) {}

  /** Returns how many payments were checked. */
  async execute(): Promise<Result<number, PaymentRepositoryError>> {
    try {
      const pending = await this.payments.findPendingCreatedBefore(new Date(Date.now() - MIN_AGE_MS), BATCH_SIZE);
      const results = await Promise.allSettled(pending.map((payment) => this.syncPayment.execute(payment)));
      return results.some((result) => result.status === 'rejected')
        ? failure(new PaymentRepositoryError())
        : success(pending.length);
    } catch {
      return failure(new PaymentRepositoryError());
    }
  }
}
