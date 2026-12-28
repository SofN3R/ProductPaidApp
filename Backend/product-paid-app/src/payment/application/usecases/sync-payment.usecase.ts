import { Inject, Injectable } from '@nestjs/common';
import type { PaymentEntity } from '../../domain/entities/payment.entity';
import { PAYMENT_GATEWAY } from '../ports/payment-gateway.port';
import type { PaymentGatewayPort, ProviderTransaction } from '../ports/payment-gateway.port';
import { PAYMENT_REPOSITORY } from '../ports/payment-repository.port';
import type { PaymentRepositoryPort } from '../ports/payment-repository.port';

const EXPIRED: ProviderTransaction = {
  externalTransactionNumber: null,
  status: 'ERROR',
  cardBrand: null,
  cardLastDigits: null,
  statusMessage: 'The payment could not be confirmed with the provider',
};

/** Brings a PENDING payment up to date with the provider. */
@Injectable()
export class SyncPaymentUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepositoryPort,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGatewayPort,
  ) {}

  async execute(payment: PaymentEntity): Promise<PaymentEntity> {
    if (!payment.isPending) return payment;

    const { id, externalTransactionNumber, transactionNumber } = payment.props;
    const found = externalTransactionNumber
      ? await this.gateway.findById(externalTransactionNumber)
      : await this.gateway.findByReference(transactionNumber);

    if (!found.ok) return payment;
    if (found.value) return this.payments.applyTransaction(id, found.value);
    if (payment.hasExpiredUnconfirmed(new Date())) return this.payments.applyTransaction(id, EXPIRED);
    return payment;
  }
}
