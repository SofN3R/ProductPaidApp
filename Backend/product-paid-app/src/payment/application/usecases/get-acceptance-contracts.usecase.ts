import { Inject, Injectable } from '@nestjs/common';
import { PAYMENT_GATEWAY } from '../ports/payment-gateway.port';
import type { PaymentGatewayPort } from '../ports/payment-gateway.port';

@Injectable()
export class GetAcceptanceContractsUseCase {
  constructor(@Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGatewayPort) {}

  execute() {
    return this.gateway.getAcceptanceContracts();
  }
}
