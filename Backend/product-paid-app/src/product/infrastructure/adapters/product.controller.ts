import {
  BadRequestException,
  Controller,
  Get,
  InternalServerErrorException,
  NotFoundException,
  Param,
} from '@nestjs/common';
import { InvalidProductIdError, ProductNotFoundError } from '../../application/errors/product.errors';
import { GetProductByIdUseCase } from '../../application/usecases/get-product-by-id.usecase';
import { GetProductsUseCase } from '../../application/usecases/get-products.usecase';

@Controller('products')
export class ProductController {
  constructor(
    private readonly getProducts: GetProductsUseCase,
    private readonly getProductById: GetProductByIdUseCase,
  ) {}

  @Get()
  async findAll() {
    const result = await this.getProducts.execute();
    if (!result.ok) throw new InternalServerErrorException(result.error.message);
    return result.value.map((product) => product.toPrimitives());
  }

  @Get(':id')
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


