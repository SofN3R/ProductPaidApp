import type { Result } from '../../../shared/application/result';
import type { UUID } from '../../../shared/domain/vo/primitives.vo';
import type { PaymentEntity } from '../../domain/entities/payment.entity';
import type {
  OrderAlreadyPaidError,
  OrderNotFoundError,
  PaymentInProgressError,
  StockUnavailableError,
} from '../errors/payment.errors';
import type { ProviderTransaction } from './payment-gateway.port';

export const PAYMENT_REPOSITORY = Symbol('PAYMENT_REPOSITORY');

export interface StartPaymentData {
  orderId: UUID;
  transactionNumber: string;
  installments: number;
}

export interface StartedPayment {
  payment: PaymentEntity;
  customerEmail: string;
}

export type StartPaymentError =
  | OrderNotFoundError
  | OrderAlreadyPaidError
  | PaymentInProgressError
  | StockUnavailableError;

export interface PaymentRepositoryPort {
  /** Atomically reserves the order's stock and records a PENDING payment. */
  start(data: StartPaymentData): Promise<Result<StartedPayment, StartPaymentError>>;
  /**
   * Atomically stores what the provider reported. A final status also marks the order as
   * PAID or returns the reserved stock. Payments that are already final are left untouched.
   */
  applyTransaction(id: UUID, transaction: ProviderTransaction): Promise<PaymentEntity>;
  findById(id: UUID): Promise<PaymentEntity | null>;
  findPendingCreatedBefore(date: Date, limit: number): Promise<PaymentEntity[]>;
}
