import { Inject, Injectable } from '@nestjs/common';
import { failure, success, type Result } from '../../../shared/application/result';
import { UUID } from '../../../shared/domain/vo/primitives.vo';
import type { PaymentEntity } from '../../domain/entities/payment.entity';
import {
  InvalidPaymentRequestError,
  PaymentNotFoundError,
  PaymentRepositoryError,
} from '../errors/payment.errors';
import { PAYMENT_REPOSITORY } from '../ports/payment-repository.port';
import type { PaymentRepositoryPort } from '../ports/payment-repository.port';
import { SyncPaymentUseCase } from './sync-payment.usecase';

export type GetPaymentError = InvalidPaymentRequestError | PaymentNotFoundError | PaymentRepositoryError;

@Injectable()
export class GetPaymentUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepositoryPort,
    private readonly syncPayment: SyncPaymentUseCase,
  ) {}

  async execute(id: string): Promise<Result<PaymentEntity, GetPaymentError>> {
    let paymentId: UUID;
    try {
      paymentId = new UUID(id);
    } catch {
      return failure(new InvalidPaymentRequestError('Payment id must be a UUID'));
    }

    try {
      const payment = await this.payments.findById(paymentId);
      return payment ? success(await this.syncPayment.execute(payment)) : failure(new PaymentNotFoundError());
    } catch {
      return failure(new PaymentRepositoryError());
    }
  }
}
