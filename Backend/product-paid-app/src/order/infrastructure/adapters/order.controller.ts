import {
  BadRequestException,
  ConflictException,
  Controller,
  Get,
  InternalServerErrorException,
  NotFoundException,
  Param,
  Post,
  Body,
} from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../shared/infrastructure/api-error.openapi';
import { ProductNotFoundError, ProductRepositoryError } from '../../../product/application/errors/product.errors';
import {
  InsufficientStockError,
  InvalidOrderRequestError,
  OrderNotFoundError,
} from '../../application/errors/order.errors';
import { CreateOrderUseCase } from '../../application/usecases/create-order.usecase';
import { GetOrderUseCase } from '../../application/usecases/get-order.usecase';
import { CreatedOrderResponse, CreateOrderRequest, OrderStatusResponse } from './order.openapi';

@ApiTags('Orders')
@Controller('orders')
export class OrderController {
  constructor(
    private readonly createOrder: CreateOrderUseCase,
    private readonly getOrder: GetOrderUseCase,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Create a PENDING order',
    description: 'The server calculates every amount; prices sent by the client are ignored.',
  })
  @ApiBody({ type: CreateOrderRequest })
  @ApiCreatedResponse({ type: CreatedOrderResponse })
  @ApiResponse({ status: 400, description: 'Invalid order data', type: ApiErrorResponse })
  @ApiResponse({ status: 404, description: 'A product does not exist', type: ApiErrorResponse })
  @ApiResponse({ status: 409, description: 'Not enough stock', type: ApiErrorResponse })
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

  /** Lets the checkout resume after a refresh. It is public, so it returns no personal data. */
  @Get(':id')
  @ApiOperation({
    summary: 'Get the status of an order and its latest payment',
    description: 'Used to resume the checkout after a refresh. Returns no personal data.',
  })
  @ApiOkResponse({ type: OrderStatusResponse })
  @ApiResponse({ status: 400, description: 'INVALID_ORDER_REQUEST: the id is not a UUID', type: ApiErrorResponse })
  @ApiResponse({ status: 404, description: 'ORDER_NOT_FOUND', type: ApiErrorResponse })
  async findById(@Param('id') id: string) {
    const result = await this.getOrder.execute(id);
    if (result.ok) return result.value;
    const { code, message } = result.error;
    if (result.error instanceof InvalidOrderRequestError) {
      throw new BadRequestException({ statusCode: 400, code, message });
    }
    if (result.error instanceof OrderNotFoundError) {
      throw new NotFoundException({ statusCode: 404, code, message });
    }
    throw new InternalServerErrorException({ statusCode: 500, code, message });
  }
}
