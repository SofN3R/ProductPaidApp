import { Body, Controller, Get, HttpException, HttpStatus, Param, Post } from '@nestjs/common';
import type { Result } from '../../../shared/application/result';
import {
  PaymentError,
  PaymentInProgressError,
  PaymentRejectedError,
  StockUnavailableError,
} from '../../application/errors/payment.errors';
import { CreatePaymentUseCase } from '../../application/usecases/create-payment.usecase';
import { GetAcceptanceContractsUseCase } from '../../application/usecases/get-acceptance-contracts.usecase';
import { GetPaymentUseCase } from '../../application/usecases/get-payment.usecase';

const HTTP_STATUS_BY_CODE: Record<string, HttpStatus> = {
  INVALID_PAYMENT_REQUEST: HttpStatus.BAD_REQUEST,
  ORDER_NOT_FOUND: HttpStatus.NOT_FOUND,
  PAYMENT_NOT_FOUND: HttpStatus.NOT_FOUND,
  ORDER_ALREADY_PAID: HttpStatus.CONFLICT,
  PAYMENT_IN_PROGRESS: HttpStatus.CONFLICT,
  STOCK_UNAVAILABLE: HttpStatus.CONFLICT,
  PAYMENT_REJECTED: HttpStatus.UNPROCESSABLE_ENTITY,
  PAYMENT_PROVIDER_UNAVAILABLE: HttpStatus.BAD_GATEWAY,
};

@Controller()
export class PaymentController {
  constructor(
    private readonly createPayment: CreatePaymentUseCase,
    private readonly getPayment: GetPaymentUseCase,
    private readonly getAcceptanceContracts: GetAcceptanceContractsUseCase,
  ) {}

  @Post('orders/:orderId/payments')
  async create(@Param('orderId') orderId: string, @Body() body: unknown) {
    return this.unwrap(await this.createPayment.execute(orderId, body)).toPrimitives();
  }

  @Get('payments/acceptance-contracts')
  async acceptanceContracts() {
    return this.unwrap(await this.getAcceptanceContracts.execute());
  }

  @Get('payments/:id')
  async findById(@Param('id') id: string) {
    return this.unwrap(await this.getPayment.execute(id)).toPrimitives();
  }

  private unwrap<T>(result: Result<T, PaymentError>): T {
    if (result.ok) return result.value;
    const { error } = result;
    const statusCode = HTTP_STATUS_BY_CODE[error.code] ?? HttpStatus.INTERNAL_SERVER_ERROR;
    throw new HttpException({ statusCode, code: error.code, message: error.message, ...this.details(error) }, statusCode);
  }

  private details(error: PaymentError) {
    if (error instanceof PaymentInProgressError) return { paymentId: error.paymentId };
    if (error instanceof StockUnavailableError) return { productId: error.productId };
    if (error instanceof PaymentRejectedError) return { fields: error.fields };
    return {};
  }
}
