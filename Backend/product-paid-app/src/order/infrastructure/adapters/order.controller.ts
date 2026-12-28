import {
  BadRequestException,
  ConflictException,
  Controller,
  InternalServerErrorException,
  NotFoundException,
  Post,
  Body,
} from '@nestjs/common';
import { ProductNotFoundError, ProductRepositoryError } from '../../../product/application/errors/product.errors';
import {
  InsufficientStockError,
  InvalidOrderRequestError,
} from '../../application/errors/order.errors';
import { CreateOrderUseCase } from '../../application/usecases/create-order.usecase';

@Controller('orders')
export class OrderController {
  constructor(private readonly createOrder: CreateOrderUseCase) {}

  @Post()
  async create(@Body() body: unknown) {
    const result = await this.createOrder.execute(body);
    if (result.ok) return result.value;
    if (result.error instanceof InvalidOrderRequestError) {
      throw new BadRequestException(result.error.message);
    }
    if (result.error instanceof ProductNotFoundError) {
      throw new NotFoundException(result.error.message);
    }
    if (result.error instanceof InsufficientStockError) {
      throw new ConflictException({
        message: result.error.message,
        productId: result.error.productId,
        available: result.error.available,
        requested: result.error.requested,
      });
    }
    if (result.error instanceof ProductRepositoryError) {
      throw new InternalServerErrorException(result.error.message);
    }
    throw new InternalServerErrorException(result.error.message);
  }
}
