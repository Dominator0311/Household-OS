import type { CartItem } from '~/types/models';
import type { ProductPriceSnapshot } from '~/services/vendors';

/** Float tolerance — must match the RPC's ABS(...) > 0.01 check exactly. */
export const PRICE_TOLERANCE = 0.01;

export type PriceDiffEntry = {
  item: CartItem;
  /** Live DB price; null if the row no longer exists. */
  livePrice: number | null;
};

export type CartPriceDiff = {
  /** Items whose live price is unchanged within tolerance and still active. */
  unchanged: CartItem[];
  /** Items whose price differs from the snapshot beyond tolerance. */
  priceChanged: PriceDiffEntry[];
  /** Items that are deleted or de-listed (vendor disabled them). */
  unavailable: PriceDiffEntry[];
};

/**
 * Compare a cart against an authoritative price snapshot. Pure — no side
 * effects, no I/O. The output drives the PriceUpdateDialog and the cart-store
 * mutations that follow user resolution.
 */
export function diffCartAgainstSnapshot(
  items: readonly CartItem[],
  snapshot: ReadonlyMap<string, ProductPriceSnapshot>,
): CartPriceDiff {
  const unchanged: CartItem[] = [];
  const priceChanged: PriceDiffEntry[] = [];
  const unavailable: PriceDiffEntry[] = [];

  for (const item of items) {
    const snap = snapshot.get(item.productId);
    if (!snap || !snap.exists || !snap.isActive || snap.price === null) {
      unavailable.push({ item, livePrice: snap?.price ?? null });
      continue;
    }
    if (Math.abs(item.unitPrice - snap.price) > PRICE_TOLERANCE) {
      priceChanged.push({ item, livePrice: snap.price });
      continue;
    }
    unchanged.push(item);
  }

  return { unchanged, priceChanged, unavailable };
}

export function hasDrift(diff: CartPriceDiff): boolean {
  return diff.priceChanged.length > 0 || diff.unavailable.length > 0;
}
