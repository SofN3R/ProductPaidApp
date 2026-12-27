import { Controller, Get, NotFoundException, Param, ParseUUIDPipe } from '@nestjs/common';
import { GetProductByIdUseCase } from '../../application/usecases/get-product-by-id.usecase';
import { GetProductsUseCase } from '../../application/usecases/get-products.usecase';

@Controller('products')
export class ProductController {
  constructor(private readonly getProducts: GetProductsUseCase, private readonly getProductById: GetProductByIdUseCase) {}

  @Get()
  async findAll() { return (await this.getProducts.execute()).map((product) => product.toPrimitives()); }

  @Get(':id')
  async findById(@Param('id', new ParseUUIDPipe()) id: string) {
    const product = await this.getProductById.execute(id);
    if (!product) throw new NotFoundException('Product not found');
    return product.toPrimitives();
  }
}
