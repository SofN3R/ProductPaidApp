import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { andThenAsync, failure, success, type Result } from '../../../shared/application/result';
import { MoneyCop, UUID } from '../../../shared/domain/vo/primitives.vo';
import { ProductRepositoryError } from '../../../product/application/errors/product.errors';
import { PRODUCT_REPOSITORY } from '../../../product/application/ports/product-repository.port';
import type { ProductRepositoryPort } from '../../../product/application/ports/product-repository.port';
import { ProductNotFoundError } from '../../../product/application/errors/product.errors';
import type { ProductEntity } from '../../../product/domain/entities/product.entity';
import { OrderEntity, ORDER_BASE_FEE_COP } from '../../domain/entities/order.entity';
import { OrderItemEntity } from '../../domain/entities/order-item.entity';
import {
  InsufficientStockError,
  InvalidOrderRequestError,
  OrderRepositoryError,
} from '../errors/order.errors';
import { ORDER_CREATION_PORT } from '../ports/order-creation.port';
import type { OrderCreationData, OrderCreationPort } from '../ports/order-creation.port';

interface NormalizedOrderInput {
  customer: { email: string; phoneNumber: string | null };
  items: Array<{ productId: UUID; quantity: number }>;
  delivery: OrderCreationData['delivery'];
}

export interface CreateOrderResponse {
  id: string;
  customerId: string;
  deliveryId: string;
  orderNumber: string;
  status: 'PENDING';
  createdAt: string;
  itemsSubtotalCop: number;
  baseFeeCop: number;
  deliveryFeeCop: number;
  totalAmountCop: number;
  items: Array<{
    productId: string;
    productName: string;
    brand: string;
    quantity: number;
    unitPriceAtPurchaseCop: number;
    totalPriceCop: number;
  }>;
}

type CreateOrderError =
  | InvalidOrderRequestError
  | ProductNotFoundError
  | InsufficientStockError
  | ProductRepositoryError
  | OrderRepositoryError;

@Injectable()
export class CreateOrderUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepositoryPort,
    @Inject(ORDER_CREATION_PORT) private readonly orders: OrderCreationPort,
  ) {}

  async execute(input: unknown): Promise<Result<CreateOrderResponse, CreateOrderError>> {
    const normalized = this.normalizeInput(input);
    return andThenAsync(normalized, async (request) => this.create(request));
  }

  private async create(
    request: NormalizedOrderInput,
  ): Promise<Result<CreateOrderResponse, CreateOrderError>> {
    let products: ProductEntity[];
    try {
      products = await this.products.findByIds(request.items.map((item) => item.productId));
    } catch {
      return failure(new ProductRepositoryError());
    }

    const productById = new Map(products.map((product) => [product.id.value.toLowerCase(), product]));
    const orderItems: OrderItemEntity[] = [];
    const responseItems: CreateOrderResponse['items'] = [];

    for (const requestedItem of request.items) {
      const product = productById.get(requestedItem.productId.value.toLowerCase());
      if (!product) return failure(new ProductNotFoundError(requestedItem.productId.value));
      if (requestedItem.quantity > product.stockQuantity.value) {
        return failure(
          new InsufficientStockError(
            product.id.value,
            product.stockQuantity.value,
            requestedItem.quantity,
          ),
        );
      }

      try {
        const orderItem = new OrderItemEntity(
          product.id,
          requestedItem.quantity,
          product.unitPriceCop,
        );
        orderItems.push(orderItem);
        responseItems.push({
          productId: product.id.value,
          productName: product.name.value,
          brand: product.brand.value,
          quantity: orderItem.quantity,
          unitPriceAtPurchaseCop: orderItem.unitPriceAtPurchaseCop.value,
          totalPriceCop: orderItem.totalPriceCop.value,
        });
      } catch {
        return failure(new InvalidOrderRequestError('The requested amount exceeds the supported limit'));
      }
    }

    let amounts: {
      itemsSubtotalCop: number;
      baseFeeCop: number;
      deliveryFeeCop: number;
      totalAmountCop: number;
    };
    try {
      const order = new OrderEntity(orderItems, new MoneyCop(this.deliveryFeeCop(request.delivery)));
      amounts = {
        itemsSubtotalCop: order.itemsSubtotalCop.value,
        baseFeeCop: order.baseFeeCop.value,
        deliveryFeeCop: order.deliveryFeeCop.value,
        totalAmountCop: order.totalAmountCop.value,
      };
    } catch {
      return failure(new InvalidOrderRequestError('Unable to calculate order amounts safely'));
    }

    const orderNumber = `ORD-${randomUUID().replaceAll('-', '').toUpperCase()}`;
    const data: OrderCreationData = {
      customer: request.customer,
      order: {
        orderNumber,
        status: 'PENDING',
        itemsSubtotalCop: amounts.itemsSubtotalCop,
        baseFeeCop: amounts.baseFeeCop,
        deliveryFeeCop: amounts.deliveryFeeCop,
        totalAmountCop: amounts.totalAmountCop,
      },
      items: orderItems.map((item) => ({
        productId: item.productId.value,
        quantity: item.quantity,
        unitPriceAtPurchaseCop: item.unitPriceAtPurchaseCop.value,
        totalPriceCop: item.totalPriceCop.value,
      })),
      delivery: request.delivery,
    };

    try {
      const saved = await this.orders.create(data);
      return success({
        ...saved,
        orderNumber,
        status: 'PENDING',
        createdAt: saved.createdAt.toISOString(),
        itemsSubtotalCop: amounts.itemsSubtotalCop,
        baseFeeCop: amounts.baseFeeCop,
        deliveryFeeCop: amounts.deliveryFeeCop,
        totalAmountCop: amounts.totalAmountCop,
        items: responseItems,
      });
    } catch {
      return failure(new OrderRepositoryError());
    }
  }

  private normalizeInput(input: unknown): Result<NormalizedOrderInput, InvalidOrderRequestError> {
    if (!this.isRecord(input)) return failure(new InvalidOrderRequestError('Request body must be an object'));
    const customer = input.customer;
    const delivery = input.delivery;
    const rawItems = input.items;

    if (!this.isRecord(customer) || !this.isRecord(delivery)) {
      return failure(new InvalidOrderRequestError('Customer and delivery information are required'));
    }
    if (typeof customer.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) {
      return failure(new InvalidOrderRequestError('A valid customer email is required'));
    }
    const customerPhone = this.optionalText(customer.phoneNumber, 20, 'customer.phoneNumber');
    if (!customerPhone.ok) return customerPhone;

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return failure(new InvalidOrderRequestError('At least one order item is required'));
    }
    if (rawItems.length > 100) {
      return failure(new InvalidOrderRequestError('An order cannot contain more than 100 item rows'));
    }

    const quantities = new Map<string, { productId: UUID; quantity: number }>();
    for (const [index, rawItem] of rawItems.entries()) {
      if (!this.isRecord(rawItem) || typeof rawItem.productId !== 'string') {
        return failure(new InvalidOrderRequestError(`items[${index}].productId must be a UUID`));
      }
      let productId: UUID;
      try {
        productId = new UUID(rawItem.productId);
      } catch {
        return failure(new InvalidOrderRequestError(`items[${index}].productId must be a UUID`));
      }
      if (!Number.isSafeInteger(rawItem.quantity) || (rawItem.quantity as number) <= 0) {
        return failure(new InvalidOrderRequestError(`items[${index}].quantity must be a positive integer`));
      }
      const key = productId.value.toLowerCase();
      const previous = quantities.get(key);
      const totalQuantity = (previous?.quantity ?? 0) + (rawItem.quantity as number);
      if (!Number.isSafeInteger(totalQuantity)) {
        return failure(new InvalidOrderRequestError('Combined product quantity is too large'));
      }
      quantities.set(key, { productId, quantity: totalQuantity });
    }

    const country = this.requiredText(delivery.country, 100, 'delivery.country');
    const city = this.requiredText(delivery.city, 100, 'delivery.city');
    const address = this.requiredText(delivery.address, 255, 'delivery.address');
    const fullName = this.requiredText(delivery.customerFullName, 255, 'delivery.customerFullName');
    const deliveryPhone = this.requiredText(delivery.customerPhone, 20, 'delivery.customerPhone');
    const department = this.optionalText(delivery.department, 100, 'delivery.department');
    const locality = this.optionalText(delivery.locality, 100, 'delivery.locality');
    const postalCode = this.optionalText(delivery.postalCode, 20, 'delivery.postalCode');
    const unitDetails = this.optionalText(delivery.unitDetails, 255, 'delivery.unitDetails');
    if (!country.ok) return country;
    if (!city.ok) return city;
    if (!address.ok) return address;
    if (!fullName.ok) return fullName;
    if (!deliveryPhone.ok) return deliveryPhone;
    if (!department.ok) return department;
    if (!locality.ok) return locality;
    if (!postalCode.ok) return postalCode;
    if (!unitDetails.ok) return unitDetails;

    return success({
      customer: {
        email: customer.email.trim().toLowerCase(),
        phoneNumber: customerPhone.value,
      },
      items: [...quantities.values()],
      delivery: {
        country: country.value,
        city: city.value,
        department: department.value,
        locality: locality.value,
        address: address.value,
        postalCode: postalCode.value,
        unitDetails: unitDetails.value,
        customerFullName: fullName.value,
        customerPhone: deliveryPhone.value,
      },
    });
  }

  private deliveryFeeCop(delivery: NormalizedOrderInput['delivery']): number {
    const country = this.normalizeLocation(delivery.country);
    const city = this.normalizeLocation(delivery.city);
    if (country !== 'colombia' && country !== 'co') return 40_000;
    if (city === 'bogota' || city === 'bogota dc' || city === 'bogota d c') return 8_000;
    return 15_000;
  }

  private normalizeLocation(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  }

  private requiredText(value: unknown, maxLength: number, field: string): Result<string, InvalidOrderRequestError> {
    if (typeof value !== 'string' || value.trim().length === 0 || value.trim().length > maxLength) {
      return failure(new InvalidOrderRequestError(`${field} is required and must not exceed ${maxLength} characters`));
    }
    return success(value.trim());
  }

  private optionalText(value: unknown, maxLength: number, field: string): Result<string | null, InvalidOrderRequestError> {
    if (value === undefined || value === null || value === '') return success(null);
    if (typeof value !== 'string' || value.trim().length > maxLength) {
      return failure(new InvalidOrderRequestError(`${field} must not exceed ${maxLength} characters`));
    }
    return success(value.trim() || null);
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
