import { supabase } from '~/lib/supabase';
import type { Order, OrderItem } from '~/types/models';

export type OrderWithItems = Order & { order_items: OrderItem[] };

export type PlaceOrderResult = {
  orderId: string;
  totalAmount: number;
  status: string;
};

export async function placeOrder(params: {
  vendorId: string;
  items: Array<{
    product_id: string;
    name: string;
    quantity: number;
    unit_price: number;
    unit: string | null;
  }>;
  deliveryNotes: string | null;
  householdId: string;
  idempotencyKey: string;
}): Promise<PlaceOrderResult> {
  const { data, error } = await supabase.functions.invoke('place-order', {
    body: {
      vendorId: params.vendorId,
      items: params.items,
      deliveryNotes: params.deliveryNotes,
      householdId: params.householdId,
      idempotencyKey: params.idempotencyKey,
    },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function cancelOrder(orderId: string): Promise<{ success: boolean }> {
  const { data, error } = await supabase.functions.invoke('cancel-order', {
    body: { orderId },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function getOrders(householdId: string): Promise<OrderWithItems[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('household_id', householdId)
    .order('placed_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  // Supabase can return null even with no error on empty results — defaulting
  // to [] keeps the cast honest. See TS H8 in the audit doc.
  return (data ?? []) as OrderWithItems[];
}

export async function getOrder(orderId: string): Promise<OrderWithItems> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', orderId)
    .single();
  if (error) throw error;
  if (!data) throw new Error('Order not found');
  return data as OrderWithItems;
}
