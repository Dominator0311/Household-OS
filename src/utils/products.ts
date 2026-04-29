import type { CartItem, VendorProduct } from '~/types/models';
import type { CartThumbnail } from '~/components/order/CartBar';
import { getImageUrl } from '~/utils/imageUrl';

/** Placeholder colors by product category */
export const CATEGORY_COLORS: Record<string, string> = {
  General: '#EDE8E0',
  Dairy: '#E0EDE8',
  'Fruits & Vegetables': '#E5EDDF',
  Vegetables: '#E5EDDF',
  Fruits: '#EDE8DF',
  Meat: '#EDDFDF',
  Fish: '#DFE8ED',
  Bakery: '#F0E8DC',
  Sweets: '#F2E6D8',
  Flowers: '#F0E4E8',
};

export const DEFAULT_PRODUCT_COLOR = '#E8E6E2';

/** Build a lookup map from a product array, keyed by product ID */
export function buildProductMap(products: VendorProduct[]): Map<string, VendorProduct> {
  const map = new Map<string, VendorProduct>();
  for (const p of products) map.set(p.id, p);
  return map;
}

/** Build a quantity lookup map from cart items */
export function buildQuantityMap(items: CartItem[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) map.set(item.productId, item.quantity);
  return map;
}

/** Create a CartItem from a VendorProduct (quantity 1) */
export function productToCartItem(product: VendorProduct): CartItem {
  return {
    productId: product.id,
    name: product.name,
    unitPrice: product.price,
    quantity: 1,
    unit: product.unit,
    imageUrl: product.image_url,
    icon: product.icon,
  };
}

/** Resolve the most recent cart items to thumbnail objects (image URL or emoji fallback) */
export function buildRecentThumbnails(
  cartItems: CartItem[],
  limit = 3,
): CartThumbnail[] {
  return cartItems
    .slice(-limit)
    .reverse()
    .map((item) => {
      const url = getImageUrl(item.imageUrl, 'thumb');
      if (url) return { type: 'image' as const, url };
      return { type: 'emoji' as const, value: item.icon ?? '📦' };
    });
}
