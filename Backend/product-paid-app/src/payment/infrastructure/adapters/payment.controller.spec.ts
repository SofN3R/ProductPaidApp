import { jest } from '@jest/globals';
import { Logger } from '@nestjs/common';
import { failure, success } from '../../../shared/application/result';
import {
  InvalidPaymentRequestError,
  OrderAlreadyPaidError,
  OrderNotFoundError,
  PaymentInProgressError,
  PaymentProviderUnavailableError,
  PaymentRejectedError,
  PaymentRepositoryError,
  StockUnavailableError,
} from '../../application/errors/payment.errors';
import type { CreatePaymentUseCase } from '../../application/usecases/create-payment.usecase';
import type { GetAcceptanceContractsUseCase } from '../../application/usecases/get-acceptance-contracts.usecase';
import type { GetPaymentUseCase } from '../../application/usecases/get-payment.usecase';
import type { GetTokenizationKeyUseCase } from '../../application/usecases/get-tokenization-key.usecase';
import type { ReconcilePendingPaymentsUseCase } from '../../application/usecases/reconcile-pending-payments.usecase';
import { PaymentReconciliationJob } from './payment-reconciliation.job';
import { PaymentController } from './payment.controller';

const useCase = (result: unknown) => ({ execute: jest.fn(async () => result) });
const makeController = (result: unknown) => {
  const fake = useCase(result);
  return new PaymentController(
    fake as unknown as CreatePaymentUseCase,
    fake as unknown as GetPaymentUseCase,
    fake as unknown as GetAcceptanceContractsUseCase,
    fake as unknown as GetTokenizationKeyUseCase,
  );
};

describe('PaymentController', () => {
  it('returns serialized payments, the contracts and the encryption key', async () => {
    const payment = { toPrimitives: () => ({ id: 'payment-1' }) };
    const controller = makeController(success(payment));
    expect(await controller.create('order', {})).toEqual({ id: 'payment-1' });
    expect(await controller.findById('payment-1')).toEqual({ id: 'payment-1' });
    expect(await controller.acceptanceContracts()).toBe(payment);
    expect(await controller.tokenizationKey()).toBe(payment);
  });

  it.each([
    [new InvalidPaymentRequestError('bad'), 400, {}],
    [new OrderNotFoundError(), 404, {}],
    [new OrderAlreadyPaidError(), 409, {}],
    [new PaymentInProgressError('payment-1'), 409, { paymentId: 'payment-1' }],
    [new StockUnavailableError('product-1'), 409, { productId: 'product-1' }],
    [new PaymentRejectedError(['token']), 422, { fields: ['token'] }],
    [new PaymentRepositoryError(), 500, {}],
    [new PaymentProviderUnavailableError(), 502, {}],
  ])('maps %p to HTTP %p', async (error, status, details) => {
    await expect(makeController(failure(error)).create('order', {})).rejects.toMatchObject({
      status,
      response: { statusCode: status, code: error.code, message: error.message, ...details },
    });
  });
});

describe('PaymentReconciliationJob', () => {
  it('logs only failed runs', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const run = (result: unknown) =>
      new PaymentReconciliationJob(useCase(result) as unknown as ReconcilePendingPaymentsUseCase).run();
    await run(success(1));
    expect(log).not.toHaveBeenCalled();
    await run(failure(new PaymentRepositoryError()));
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});
