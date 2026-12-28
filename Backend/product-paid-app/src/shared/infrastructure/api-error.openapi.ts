import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiErrorResponse {
  @ApiProperty({ example: 404 }) statusCode: number;
  @ApiPropertyOptional({ example: 'ORDER_NOT_FOUND', description: 'Stable code, on the routes that define one.' })
  code?: string;
  @ApiProperty({ example: 'Order not found' }) message: string;
}
