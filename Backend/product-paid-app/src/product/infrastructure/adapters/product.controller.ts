import {
  BadRequestException,
  Controller,
  Get,
  InternalServerErrorException,
  NotFoundException,
  Param,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../shared/infrastructure/api-error.openapi';
import { InvalidProductIdError, ProductNotFoundError } from '../../application/errors/product.errors';
import { GetProductByIdUseCase } from '../../application/usecases/get-product-by-id.usecase';
import { GetProductsUseCase } from '../../application/usecases/get-products.usecase';
import { ProductResponse } from './product.openapi';

@ApiTags('Catalog')
@Controller('products')
export class ProductController {
  constructor(
    private readonly getProducts: GetProductsUseCase,
    private readonly getProductById: GetProductByIdUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List the products with their stock' })
  @ApiOkResponse({ type: [ProductResponse] })
  async findAll() {
    const result = await this.getProducts.execute();
    if (!result.ok) throw new InternalServerErrorException(result.error.message);
    return result.value.map((product) => product.toPrimitives());
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a product' })
  @ApiOkResponse({ type: ProductResponse })
  @ApiResponse({ status: 400, description: 'The id is not a UUID', type: ApiErrorResponse })
  @ApiResponse({ status: 404, description: 'Product not found', type: ApiErrorResponse })
  async findById(@Param('id') id: string) {
    const result = await this.getProductById.execute(id);
    if (result.ok) return result.value.toPrimitives();
    if (result.error instanceof InvalidProductIdError) {
      throw new BadRequestException(result.error.message);
    }
    if (result.error instanceof ProductNotFoundError) {
      throw new NotFoundException(result.error.message);
    }
    throw new InternalServerErrorException(result.error.message);
  }
}


