import { ApiProperty } from '@nestjs/swagger';

export class CreatePaymentRequest {
  @ApiProperty({ description: 'Token the payment provider returned for the encrypted card.', maxLength: 255 })
  cardToken: string;
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 36, example: 1 }) installments: number;
  @ApiProperty({ description: '`termsAndConditions.token` of the accepted contracts.' }) acceptanceToken: string;
  @ApiProperty({ description: '`personalDataAuthorization.token` of the accepted contracts.' })
  personalDataAuthToken: string;
}

export class PaymentResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ format: 'uuid' }) orderId: string;
  @ApiProperty({ example: 'PAY-0F3C…' }) transactionNumber: string;
  @ApiProperty({ type: String, nullable: true }) externalTransactionNumber: string | null;
  @ApiProperty({ enum: ['PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR'] }) status: string;
  @ApiProperty({ type: 'integer', example: 93000 }) amountCop: number;
  @ApiProperty({ type: 'integer', example: 1 }) installments: number;
  @ApiProperty({ type: String, nullable: true, example: 'VISA' }) cardBrand: string | null;
  @ApiProperty({ type: String, nullable: true, example: '4242' }) cardLastDigits: string | null;
  @ApiProperty({ type: String, nullable: true }) statusMessage: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt: string;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) approvedAt: string | null;
}

class AcceptanceContractResponse {
  @ApiProperty() token: string;
  @ApiProperty({ format: 'uri', description: 'PDF the buyer must be able to read.' }) permalink: string;
}

export class AcceptanceContractsResponse {
  @ApiProperty() termsAndConditions: AcceptanceContractResponse;
  @ApiProperty() personalDataAuthorization: AcceptanceContractResponse;
}

export class TokenizationKeyResponse {
  @ApiProperty({ example: '-----BEGIN PUBLIC KEY-----\n…', description: 'PEM public key: it encrypts, never decrypts.' })
  publicKey: string;
}
