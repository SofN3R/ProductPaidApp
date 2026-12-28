import { ApiProperty } from '@nestjs/swagger';

export class CategoryResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ example: 'Clothes' }) name: string;
  @ApiProperty({ example: 'COD-cg-01' }) code: string;
}
