import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { failure, success, type Result } from '../../../../shared/application/result';
import type { MoneyCop } from '../../../../shared/domain/vo/primitives.vo';
import type { PaymentStatus } from '../../../domain/entities/payment.entity';
import { PaymentProviderUnavailableError, PaymentRejectedError } from '../../../application/errors/payment.errors';
import type {
  AcceptanceContracts,
  ChargeRequest,
  PaymentGatewayPort,
  ProviderTransaction,
  TokenizationKey,
} from '../../../application/ports/payment-gateway.port';
import { PAYMENT_PROVIDER_CONFIG } from '../../config/payment-provider.config';
import type { PaymentProviderConfig } from '../../config/payment-provider.config';

const TIMEOUT_MS = 15_000;
const CURRENCY = 'COP';
const STATUSES: readonly string[] = ['PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR'];

interface TransactionDto {
  id: string;
  status: PaymentStatus;
  status_message?: string | null;
  payment_method?: { extra?: { brand?: string; last_four?: string } };
}

interface ContractDto {
  acceptance_token: string;
  permalink: string;
}

interface MerchantDto {
  presigned_acceptance: ContractDto;
  presigned_personal_data_auth: ContractDto;
}

interface ProviderResponse {
  status: number;
  body: { data?: unknown; error?: { messages?: Record<string, unknown> } };
}

@Injectable()
export class HttpPaymentGateway implements PaymentGatewayPort {
  constructor(@Inject(PAYMENT_PROVIDER_CONFIG) private readonly config: PaymentProviderConfig) {}

  async getAcceptanceContracts(): Promise<Result<AcceptanceContracts, PaymentProviderUnavailableError>> {
    try {
      const { data } = (
        await this.request('/merchants/info', { headers: { 'x-merchant-public-key': this.config.publicKey } })
      ).body as { data: MerchantDto };
      return success({
        termsAndConditions: this.toContract(data.presigned_acceptance),
        personalDataAuthorization: this.toContract(data.presigned_personal_data_auth),
      });
    } catch {
      return failure(new PaymentProviderUnavailableError());
    }
  }

  async getTokenizationKey(): Promise<Result<TokenizationKey, PaymentProviderUnavailableError>> {
    try {
      const { body } = await this.request('/tokens/keys/tokenization', {
        headers: { Authorization: `Bearer ${this.config.publicKey}` },
      });
      const publicKey = (body.data as Partial<TokenizationKey> | undefined)?.publicKey;
      if (!publicKey?.includes('BEGIN PUBLIC KEY')) return failure(new PaymentProviderUnavailableError());
      return success({ publicKey });
    } catch {
      return failure(new PaymentProviderUnavailableError());
    }
  }

  async charge(
    charge: ChargeRequest,
  ): Promise<Result<ProviderTransaction, PaymentRejectedError | PaymentProviderUnavailableError>> {
    const amountInCents = this.toCents(charge.amount);
    if (amountInCents === null) return failure(new PaymentRejectedError(['amount_in_cents']));

    try {
      const { status, body } = await this.request('/transactions', {
        method: 'POST',
        headers: this.privateHeaders(),
        body: JSON.stringify({
          amount_in_cents: amountInCents,
          currency: CURRENCY,
          customer_email: charge.customerEmail,
          payment_method_type: 'CARD',
          payment_method: { type: 'CARD', token: charge.cardToken, installments: charge.installments },
          reference: charge.reference,
          signature: this.sign(charge.reference, amountInCents),
          acceptance_token: charge.acceptanceToken,
          accept_personal_auth: charge.personalDataAuthToken,
        }),
      });
      if (this.isRejection(status)) {
        return failure(new PaymentRejectedError(Object.keys(body.error?.messages ?? {})));
      }
      return success(this.toTransaction(body.data));
    } catch {
      return failure(new PaymentProviderUnavailableError());
    }
  }

  async findById(id: string): Promise<Result<ProviderTransaction, PaymentProviderUnavailableError>> {
    try {
      const { body } = await this.request(`/transactions/${encodeURIComponent(id)}`, {
        headers: this.privateHeaders(),
      });
      return success(this.toTransaction(body.data));
    } catch {
      return failure(new PaymentProviderUnavailableError());
    }
  }

  async findByReference(
    reference: string,
  ): Promise<Result<ProviderTransaction | null, PaymentProviderUnavailableError>> {
    try {
      const { body } = await this.request(`/transactions?reference=${encodeURIComponent(reference)}`, {
        headers: this.privateHeaders(),
      });
      // Anything other than a list is unknown, which must not be read as "no charge exists".
      if (!Array.isArray(body.data)) return failure(new PaymentProviderUnavailableError());
      return success(body.data.length > 0 ? this.toTransaction(body.data[0]) : null);
    } catch {
      return failure(new PaymentProviderUnavailableError());
    }
  }

  private async request(path: string, init: RequestInit): Promise<ProviderResponse> {
    const response = await fetch(`${this.config.url}${path}`, {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return { status: response.status, body: (await response.json().catch(() => ({}))) as ProviderResponse['body'] };
  }

  private privateHeaders(): Record<string, string> {
    return { 'Content-Type': 'application/json', Authorization: `Bearer ${this.config.privateKey}` };
  }

  /** A timeout (408), rate limit (429) or 5xx does not prove that the charge was not created. */
  private isRejection(status: number): boolean {
    return status >= 400 && status < 500 && status !== 408 && status !== 429;
  }

  private sign(reference: string, amountInCents: number): string {
    return createHash('sha256')
      .update(`${reference}${amountInCents}${CURRENCY}${this.config.integritySecret}`)
      .digest('hex');
  }

  private toCents(amount: MoneyCop): number | null {
    const cents = amount.value * 100;
    return Number.isSafeInteger(cents) ? cents : null;
  }

  private toContract(dto: ContractDto) {
    return { token: dto.acceptance_token, permalink: dto.permalink };
  }

  private toTransaction(data: unknown): ProviderTransaction {
    const dto = data as TransactionDto | undefined;
    if (!dto?.id || !STATUSES.includes(dto.status)) throw new Error('Unexpected provider response');
    return {
      externalTransactionNumber: dto.id,
      status: dto.status,
      cardBrand: dto.payment_method?.extra?.brand ?? null,
      cardLastDigits: dto.payment_method?.extra?.last_four ?? null,
      statusMessage: dto.status_message ?? null,
    };
  }
}
