import { supabase } from '~/lib/supabase';
import type { Vendor, VendorProduct } from '~/types/models';

export async function getVendors(): Promise<Vendor[]> {
  const { data, error } = await supabase
    .from('vendors')
    .select('*')
    .eq('is_active', true)
    .order('name')
    .limit(200);
  if (error) throw error;
  return (data ?? []) as Vendor[];
}

export async function getVendor(vendorId: string): Promise<Vendor> {
  const { data, error } = await supabase
    .from('vendors')
    .select('*')
    .eq('id', vendorId)
    .single();
  if (error) throw error;
  if (!data) throw new Error('Vendor not found');
  return data as Vendor;
}

export async function getVendorProducts(vendorId: string): Promise<VendorProduct[]> {
  const { data, error } = await supabase
    .from('vendor_products')
    .select('*')
    .eq('vendor_id', vendorId)
    .eq('is_active', true)
    .order('sort_order')
    .limit(500);
  if (error) throw error;
  return (data ?? []) as VendorProduct[];
}

/**
 * Snapshot of a product's authoritative pricing/availability state at a
 * point in time. `exists: false` means the row was deleted; `exists: true`
 * with `isActive: false` means the vendor de-listed it.
 */
export type ProductPriceSnapshot = {
  productId: string;
  exists: boolean;
  isActive: boolean;
  price: number | null;
};

/**
 * Batched fetch of current price + availability for a set of product ids.
 * Used by checkout's pre-flight validation to surface client/server price
 * drift before the place-order RPC rejects with "Price mismatch". This is a
 * UX preview only — the RPC remains the security boundary.
 */
export async function fetchProductPriceSnapshot(
  productIds: readonly string[],
): Promise<Map<string, ProductPriceSnapshot>> {
  if (productIds.length === 0) return new Map();

  const { data, error } = await supabase
    .from('vendor_products')
    .select('id, price, is_active')
    .in('id', productIds as string[]);
  if (error) throw error;

  const result = new Map<string, ProductPriceSnapshot>();
  for (const id of productIds) {
    result.set(id, { productId: id, exists: false, isActive: false, price: null });
  }
  for (const row of (data ?? []) as { id: string; price: number; is_active: boolean }[]) {
    result.set(row.id, {
      productId: row.id,
      exists: true,
      isActive: row.is_active,
      price: Number(row.price),
    });
  }
  return result;
}
