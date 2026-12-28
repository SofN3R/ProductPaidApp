import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { OrderCreationData, OrderCreationPort } from '../../../application/ports/order-creation.port';
import { CustomerOrmEntity } from './customer.orm-entity';
import { DeliveryOrmEntity } from './delivery.orm-entity';
import { OrderItemOrmEntity } from './order-item.orm-entity';
import { OrderOrmEntity } from './order.orm-entity';

@Injectable()
export class PostgresOrderRepository implements OrderCreationPort {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  create(data: OrderCreationData) {
    return this.dataSource.transaction(async (manager) => {
      const customerRepository = manager.getRepository(CustomerOrmEntity);
      let customer = await customerRepository.findOne({ where: { email: data.customer.email } });
      if (!customer) {
        customer = await customerRepository.save(
          customerRepository.create({
            email: data.customer.email,
            phoneNumber: data.customer.phoneNumber,
          }),
        );
      } else if (data.customer.phoneNumber && customer.phoneNumber !== data.customer.phoneNumber) {
        customer.phoneNumber = data.customer.phoneNumber;
        await customerRepository.save(customer);
      }

      const createdAt = new Date();
      const orderRepository = manager.getRepository(OrderOrmEntity);
      const order = await orderRepository.save(
        orderRepository.create({
          customerId: customer.id,
          orderNumber: data.order.orderNumber,
          status: data.order.status,
          itemsSubtotalCop: String(data.order.itemsSubtotalCop),
          baseFeeCop: String(data.order.baseFeeCop),
          deliveryFeeCop: String(data.order.deliveryFeeCop),
          totalAmountCop: String(data.order.totalAmountCop),
          createdAt,
        }),
      );

      const itemRepository = manager.getRepository(OrderItemOrmEntity);
      await itemRepository.save(
        data.items.map((item) =>
          itemRepository.create({
            orderId: order.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPriceAtPurchaseCop: String(item.unitPriceAtPurchaseCop),
            totalPriceCop: String(item.totalPriceCop),
            createdAt,
          }),
        ),
      );

      const deliveryRepository = manager.getRepository(DeliveryOrmEntity);
      const delivery = await deliveryRepository.save(
        deliveryRepository.create({ orderId: order.id, ...data.delivery, createdAt, updatedAt: null }),
      );

      return {
        id: order.id,
        customerId: customer.id,
        deliveryId: delivery.id,
        createdAt,
      };
    });
  }
}
