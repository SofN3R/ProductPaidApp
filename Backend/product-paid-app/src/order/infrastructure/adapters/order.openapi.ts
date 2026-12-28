import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class CustomerRequest {
  @ApiProperty({ example: 'buyer@example.com' }) email: string;
  @ApiPropertyOptional({ example: '3001234567', maxLength: 20 }) phoneNumber?: string;
}

class OrderItemRequest {
  @ApiProperty({ format: 'uuid', example: '75b906f0-825d-4a1e-aa02-50bf340bfcf1' }) productId: string;
  @ApiProperty({ type: 'integer', minimum: 1, example: 1 }) quantity: number;
}

class DeliveryRequest {
  @ApiProperty({ example: 'Colombia', maxLength: 100 }) country: string;
  @ApiProperty({ example: 'Bogotá', maxLength: 100 }) city: string;
  @ApiPropertyOptional({ example: 'Cundinamarca', maxLength: 100 }) department?: string;
  @ApiPropertyOptional({ example: 'Chapinero', maxLength: 100 }) locality?: string;
  @ApiProperty({ example: 'Calle 1 # 2-3', maxLength: 255 }) address: string;
  @ApiPropertyOptional({ example: '110111', maxLength: 20 }) postalCode?: string;
  @ApiPropertyOptional({ example: 'Apto 101', maxLength: 255 }) unitDetails?: string;
  @ApiProperty({ example: 'Test Buyer', maxLength: 255 }) customerFullName: string;
  @ApiProperty({ example: '3001234567', maxLength: 20 }) customerPhone: string;
}

export class CreateOrderRequest {
  @ApiProperty() customer: CustomerRequest;
  @ApiProperty({ type: [OrderItemRequest], minItems: 1, maxItems: 100 }) items: OrderItemRequest[];
  @ApiProperty() delivery: DeliveryRequest;
}

class OrderAmounts {
  @ApiProperty({ type: 'integer', example: 80000 }) itemsSubtotalCop: number;
  @ApiProperty({ type: 'integer', example: 5000 }) baseFeeCop: number;
  @ApiProperty({ type: 'integer', example: 8000 }) deliveryFeeCop: number;
  @ApiProperty({ type: 'integer', example: 93000 }) totalAmountCop: number;
}

class CreatedOrderItem {
  @ApiProperty({ format: 'uuid' }) productId: string;
  @ApiProperty({ example: 'Jean Azul' }) productName: string;
  @ApiProperty({ example: 'Koal' }) brand: string;
  @ApiProperty({ type: 'integer', example: 1 }) quantity: number;
  @ApiProperty({ type: 'integer', example: 80000 }) unitPriceAtPurchaseCop: number;
  @ApiProperty({ type: 'integer', example: 80000 }) totalPriceCop: number;
}

export class CreatedOrderResponse extends OrderAmounts {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ format: 'uuid' }) customerId: string;
  @ApiProperty({ format: 'uuid' }) deliveryId: string;
  @ApiProperty({ example: 'ORD-0F3C…' }) orderNumber: string;
  @ApiProperty({ enum: ['PENDING'] }) status: string;
  @ApiProperty({ format: 'date-time' }) createdAt: string;
  @ApiProperty({ type: [CreatedOrderItem] }) items: CreatedOrderItem[];
}

class OrderItemSummary {
  @ApiProperty({ format: 'uuid' }) productId: string;
  @ApiProperty({ type: 'integer', example: 1 }) quantity: number;
}

class LastPayment {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ enum: ['PENDING', 'APPROVED', 'DECLINED', 'VOIDED', 'ERROR'] }) status: string;
}

export class OrderStatusResponse extends OrderAmounts {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ enum: ['PENDING', 'PAID'] }) status: string;
  @ApiProperty({ type: [OrderItemSummary] }) items: OrderItemSummary[];
  @ApiProperty({ type: LastPayment, nullable: true }) lastPayment: LastPayment | null;
}
