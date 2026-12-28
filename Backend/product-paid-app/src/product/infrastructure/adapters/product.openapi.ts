import { ApiProperty } from '@nestjs/swagger';

export class ProductResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ format: 'uuid' }) categoryId: string;
  @ApiProperty({ example: 'Jean Azul' }) name: string;
  @ApiProperty({ example: 'Koal' }) brand: string;
  @ApiProperty({ example: 'Blue Jean' }) description: string;
  @ApiProperty({ type: String, format: 'uri', nullable: true }) imageUrl: string | null;
  @ApiProperty({ type: 'integer', example: 80000 }) unitPriceCop: number;
  @ApiProperty({ type: 'integer', example: 140 }) stockQuantity: number;
  @ApiProperty() isActive: boolean;
}
