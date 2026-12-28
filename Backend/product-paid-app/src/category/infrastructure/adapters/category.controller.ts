import { Controller, Get, InternalServerErrorException } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetCategoriesUseCase } from '../../application/usecases/get-categories.usecase';
import { CategoryResponse } from './category.openapi';

@ApiTags('Catalog')
@Controller('categories')
export class CategoryController {
  constructor(private readonly getCategories: GetCategoriesUseCase) {}

  @Get()
  @ApiOperation({ summary: 'List the categories' })
  @ApiOkResponse({ type: [CategoryResponse] })
  async findAll() {
    const result = await this.getCategories.execute();
    if (!result.ok) throw new InternalServerErrorException(result.error.message);
    return result.value.map((category) => category.toPrimitives());
  }
}
