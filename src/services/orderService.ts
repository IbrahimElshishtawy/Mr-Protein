import type { BagItem, CustomerOrderInput, OrderRecord } from '@/types';

export interface CreateOrderPayload {
  customer: CustomerOrderInput;
  items: Array<{ productId: string; quantity: number }>;
  idempotencyKey: string;
}

export interface TrackOrderResponse {
  orderRef: string;
  status: OrderRecord['status'];
  createdAt: string;
  updatedAt: string;
  currency: string;
  subtotal: number | null;
  deliveryCost: number | null;
  total: number | null;
  hasUnpricedItems: boolean;
  publicNote?: string;
  items: OrderRecord['items'];
  city: string;
  governorate: string;
}

export async function submitOrder(
  customer: CustomerOrderInput,
  bagItems: BagItem[],
  idempotencyKey: string
): Promise<OrderRecord> {
  const payload: CreateOrderPayload = {
    customer,
    items: bagItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    idempotencyKey,
  };

  const response = await fetch('/api/orders/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as { order?: OrderRecord; error?: string };
  if (!response.ok || !data.order) {
    throw new Error(data.error || 'تعذر تسجيل الطلب حاليًا. يرجى المحاولة مرة أخرى.');
  }
  return data.order;
}

export async function trackOrder(orderRef: string, phone: string): Promise<TrackOrderResponse> {
  const response = await fetch('/api/orders/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderRef, phone }),
  });

  const data = (await response.json()) as { order?: TrackOrderResponse; error?: string };
  if (!response.ok || !data.order) {
    throw new Error(data.error || 'لم يتم العثور على طلب مطابق لهذه البيانات.');
  }
  return data.order;
}
