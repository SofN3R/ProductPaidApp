import { MoneyCop, UUID } from '../../../shared/domain/vo/primitives.vo';

export type PaymentStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';

/** How long an attempt the provider does not know about may hold its reserved stock. */
export const UNCONFIRMED_PAYMENT_TTL_MS = 10 * 60 * 1000;

export interface PaymentProps {
  id: UUID;
  orderId: UUID;
  transactionNumber: string;
  externalTransactionNumber: string | null;
  status: PaymentStatus;
  amountCop: MoneyCop;
  installments: number;
  cardBrand: string | null;
  cardLastDigits: string | null;
  providerStatusMessage: string | null;
  createdAt: Date;
  approvedAt: Date | null;
}

export class PaymentEntity {
  constructor(readonly props: PaymentProps) {
    if (!Number.isSafeInteger(props.installments) || props.installments <= 0) {
      throw new Error('Payment installments must be a positive integer');
    }
  }

  get isPending(): boolean {
    return this.props.status === 'PENDING';
  }

  hasExpiredUnconfirmed(now: Date): boolean {
    return (
      this.isPending &&
      this.props.externalTransactionNumber === null &&
      now.getTime() - this.props.createdAt.getTime() > UNCONFIRMED_PAYMENT_TTL_MS
    );
  }

  toPrimitives() {
    const { props } = this;
    return {
      id: props.id.value,
      orderId: props.orderId.value,
      transactionNumber: props.transactionNumber,
      externalTransactionNumber: props.externalTransactionNumber,
      status: props.status,
      amountCop: props.amountCop.value,
      installments: props.installments,
      cardBrand: props.cardBrand,
      cardLastDigits: props.cardLastDigits,
      statusMessage: props.providerStatusMessage,
      createdAt: props.createdAt.toISOString(),
      approvedAt: props.approvedAt?.toISOString() ?? null,
    };
  }
}
