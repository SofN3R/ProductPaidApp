import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { andThenAsync, failure, success, type Result } from '../../../shared/application/result';
import { UUID } from '../../../shared/domain/vo/primitives.vo';
import type { PaymentEntity } from '../../domain/entities/payment.entity';
import {
  InvalidPaymentRequestError,
  PaymentRejectedError,
  PaymentRepositoryError,
} from '../errors/payment.errors';
import { PAYMENT_GATEWAY } from '../ports/payment-gateway.port';
import type { PaymentGatewayPort } from '../ports/payment-gateway.port';
import { PAYMENT_REPOSITORY } from '../ports/payment-repository.port';
import type {
  PaymentRepositoryPort,
  StartedPayment,
  StartPaymentError,
} from '../ports/payment-repository.port';

const MAX_INSTALLMENTS = 36;
const MAX_CARD_TOKEN_LENGTH = 255;
const MAX_ACCEPTANCE_TOKEN_LENGTH = 4096;

interface PaymentRequest {
  orderId: UUID;
  cardToken: string;
  installments: number;
  acceptanceToken: string;
  personalDataAuthToken: string;
}

export type CreatePaymentError =
  | InvalidPaymentRequestError
  | StartPaymentError
  | PaymentRejectedError
  | PaymentRepositoryError;

@Injectable()
export class CreatePaymentUseCase {
  constructor(
    @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepositoryPort,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGatewayPort,
  ) {}

  async execute(orderId: string, body: unknown): Promise<Result<PaymentEntity, CreatePaymentError>> {
    return andThenAsync(this.validate(orderId, body), async (request) =>
      andThenAsync(await this.start(request), (started) => this.charge(request, started)),
    );
  }

  private async start(
    request: PaymentRequest,
  ): Promise<Result<StartedPayment, StartPaymentError | PaymentRepositoryError>> {
    try {
      return await this.payments.start({
        orderId: request.orderId,
        // The provider accepts each reference only once, so every attempt needs its own.
        transactionNumber: `PAY-${randomUUID().replaceAll('-', '').toUpperCase()}`,
        installments: request.installments,
      });
    } catch {
      return failure(new PaymentRepositoryError());
    }
  }

  private async charge(
    request: PaymentRequest,
    { payment, customerEmail }: StartedPayment,
  ): Promise<Result<PaymentEntity, PaymentRejectedError>> {
    const charged = await this.gateway.charge({
      reference: payment.props.transactionNumber,
      amount: payment.props.amountCop,
      customerEmail,
      cardToken: request.cardToken,
      installments: request.installments,
      acceptanceToken: request.acceptanceToken,
      personalDataAuthToken: request.personalDataAuthToken,
    });

    if (charged.ok) {
      return success(await this.payments.applyTransaction(payment.props.id, charged.value).catch(() => payment));
    }
    if (charged.error instanceof PaymentRejectedError) {
      // If this write fails, reconciliation releases the stock once the attempt expires.
      await this.payments
        .applyTransaction(payment.props.id, {
          externalTransactionNumber: null,
          status: 'ERROR',
          cardBrand: null,
          cardLastDigits: null,
          statusMessage: charged.error.message,
        })
        .catch(() => undefined);
      return failure(charged.error);
    }
    // The charge may exist despite the failed response: stay PENDING until it can be confirmed.
    return success(payment);
  }

  private validate(orderId: string, body: unknown): Result<PaymentRequest, InvalidPaymentRequestError> {
    let id: UUID;
    try {
      id = new UUID(orderId);
    } catch {
      return failure(new InvalidPaymentRequestError('orderId must be a UUID'));
    }
    if (typeof body !== 'object' || body === null) {
      return failure(new InvalidPaymentRequestError('Request body must be an object'));
    }

    const { cardToken, installments, acceptanceToken, personalDataAuthToken } = body as Record<string, unknown>;
    if (!this.isText(cardToken, MAX_CARD_TOKEN_LENGTH)) {
      return failure(new InvalidPaymentRequestError('cardToken is required'));
    }
    if (
      typeof installments !== 'number' ||
      !Number.isInteger(installments) ||
      installments < 1 ||
      installments > MAX_INSTALLMENTS
    ) {
      return failure(
        new InvalidPaymentRequestError(`installments must be an integer between 1 and ${MAX_INSTALLMENTS}`),
      );
    }
    if (!this.isText(acceptanceToken, MAX_ACCEPTANCE_TOKEN_LENGTH)) {
      return failure(new InvalidPaymentRequestError('acceptanceToken is required'));
    }
    if (!this.isText(personalDataAuthToken, MAX_ACCEPTANCE_TOKEN_LENGTH)) {
      return failure(new InvalidPaymentRequestError('personalDataAuthToken is required'));
    }
    return success({ orderId: id, cardToken, installments, acceptanceToken, personalDataAuthToken });
  }

  private isText(value: unknown, maxLength: number): value is string {
    return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
  }
}
