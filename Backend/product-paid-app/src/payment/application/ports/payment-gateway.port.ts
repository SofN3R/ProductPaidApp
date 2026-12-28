import type { Result } from '../../../shared/application/result';
import type { MoneyCop } from '../../../shared/domain/vo/primitives.vo';
import type { PaymentStatus } from '../../domain/entities/payment.entity';
import type { PaymentProviderUnavailableError, PaymentRejectedError } from '../errors/payment.errors';

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface AcceptanceContract {
  token: string;
  permalink: string;
}

export interface AcceptanceContracts {
  termsAndConditions: AcceptanceContract;
  personalDataAuthorization: AcceptanceContract;
}

export interface TokenizationKey {
  /** PEM public key the browser uses to encrypt the card. */
  publicKey: string;
}

export interface ChargeRequest {
  reference: string;
  amount: MoneyCop;
  customerEmail: string;
  cardToken: string;
  installments: number;
  acceptanceToken: string;
  personalDataAuthToken: string;
}

export interface ProviderTransaction {
  externalTransactionNumber: string | null;
  status: PaymentStatus;
  cardBrand: string | null;
  cardLastDigits: string | null;
  statusMessage: string | null;
}

export interface PaymentGatewayPort {
  getAcceptanceContracts(): Promise<Result<AcceptanceContracts, PaymentProviderUnavailableError>>;
  getTokenizationKey(): Promise<Result<TokenizationKey, PaymentProviderUnavailableError>>;
  /** `PaymentRejectedError` means no charge exists; `PaymentProviderUnavailableError` means it is unknown. */
  charge(
    request: ChargeRequest,
  ): Promise<Result<ProviderTransaction, PaymentRejectedError | PaymentProviderUnavailableError>>;
  findById(id: string): Promise<Result<ProviderTransaction, PaymentProviderUnavailableError>>;
  findByReference(
    reference: string,
  ): Promise<Result<ProviderTransaction | null, PaymentProviderUnavailableError>>;
}
