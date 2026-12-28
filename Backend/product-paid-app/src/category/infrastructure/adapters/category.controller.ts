import { Controller, Get, InternalServerErrorException } from '@nestjs/common';
import { GetCategoriesUseCase } from '../../application/usecases/get-categories.usecase';

@Controller('categories')
export class CategoryController {
  constructor(private readonly getCategories: GetCategoriesUseCase) {}

  @Get()
  async findAll() {
    const result = await this.getCategories.execute();
    if (!result.ok) throw new InternalServerErrorException(result.error.message);
    return result.value.map((category) => category.toPrimitives());
  }
}
