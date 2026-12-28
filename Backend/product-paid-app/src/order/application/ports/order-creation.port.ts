export const ORDER_CREATION_PORT = Symbol('ORDER_CREATION_PORT');

export interface OrderCreationData {
  customer: { email: string; phoneNumber: string | null };
  order: {
    orderNumber: string;
    status: 'PENDING';
    itemsSubtotalCop: number;
    baseFeeCop: number;
    deliveryFeeCop: number;
    totalAmountCop: number;
  };
  items: Array<{
    productId: string;
    quantity: number;
    unitPriceAtPurchaseCop: number;
    totalPriceCop: number;
  }>;
  delivery: {
    country: string;
    city: string;
    department: string | null;
    locality: string | null;
    address: string;
    postalCode: string | null;
    unitDetails: string | null;
    customerFullName: string;
    customerPhone: string;
  };
}

export interface OrderCreationPort {
  create(data: OrderCreationData): Promise<{
    id: string;
    customerId: string;
    deliveryId: string;
    createdAt: Date;
  }>;
}
