import { postJson } from '../../../shared/api/httpClient.ts'
import type { Customer, Delivery, Order } from '../checkoutSlice.ts'

export interface OrderRequest {
  productId: string
  quantity: number
  customer: Customer
  delivery: Delivery
}

export async function createOrder(request: OrderRequest): Promise<Order> {
  const { productId, quantity, customer, delivery } = request
  const order = await postJson<Order>('/orders', {
    customer,
    items: [{ productId, quantity }],
    delivery: {
      ...delivery,
      department: delivery.department || undefined,
      locality: delivery.locality || undefined,
      postalCode: delivery.postalCode || undefined,
      unitDetails: delivery.unitDetails || undefined,
    },
  })

  return {
    id: order.id,
    itemsSubtotalCop: order.itemsSubtotalCop,
    baseFeeCop: order.baseFeeCop,
    deliveryFeeCop: order.deliveryFeeCop,
    totalAmountCop: order.totalAmountCop,
  }
}
