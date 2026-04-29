import { diffCartAgainstSnapshot, hasDrift, PRICE_TOLERANCE } from './cartPriceDiff';
import type { CartItem } from '~/types/models';
import type { ProductPriceSnapshot } from '~/services/vendors';

/**
 * diffCartAgainstSnapshot is the engine behind the PriceUpdateDialog.
 * It compares the local (potentially stale) cart against the authoritative
 * server snapshot and bucketizes each item into unchanged / priceChanged /
 * unavailable. Two correctness properties matter:
 *
 *   1. The tolerance must match the RPC's `ABS(...) > 0.01` check exactly.
 *      If they desync, the dialog can show "everything's fine" right
 *      before the RPC rejects with a price mismatch — defeating B6.
 *   2. The three buckets must be mutually exclusive and exhaustive.
 *      Every item in the cart goes into exactly one bucket.
 */

function makeItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    productId: 'p1',
    name: 'Test product',
    unitPrice: 100,
    quantity: 2,
    unit: 'kg',
    imageUrl: null,
    icon: null,
    ...overrides,
  };
}

function makeSnap(
  overrides: Partial<ProductPriceSnapshot> & { productId: string },
): [string, ProductPriceSnapshot] {
  return [
    overrides.productId,
    {
      productId: overrides.productId,
      exists: overrides.exists ?? true,
      isActive: overrides.isActive ?? true,
      price: overrides.price ?? 100,
    },
  ];
}

describe('diffCartAgainstSnapshot', () => {
  describe('unchanged bucket', () => {
    it('puts items with exactly matching prices in unchanged', () => {
      const items = [makeItem({ productId: 'p1', unitPrice: 100 })];
      const snap = new Map([makeSnap({ productId: 'p1', price: 100 })]);
      const diff = diffCartAgainstSnapshot(items, snap);
      expect(diff.unchanged).toHaveLength(1);
      expect(diff.priceChanged).toHaveLength(0);
      expect(diff.unavailable).toHaveLength(0);
    });

    it('treats sub-tolerance differences as unchanged (floating-point safety)', () => {
      const items = [makeItem({ productId: 'p1', unitPrice: 100 })];
      const snap = new Map([makeSnap({ productId: 'p1', price: 100.005 })]);
      const diff = diffCartAgainstSnapshot(items, snap);
      expect(diff.unchanged).toHaveLength(1);
      expect(diff.priceChanged).toHaveLength(0);
    });
  });

  describe('priceChanged bucket', () => {
    it('puts items with differences > tolerance in priceChanged', () => {
      const items = [makeItem({ productId: 'p1', unitPrice: 100 })];
      const snap = new Map([makeSnap({ productId: 'p1', price: 120 })]);
      const diff = diffCartAgainstSnapshot(items, snap);
      expect(diff.priceChanged).toHaveLength(1);
      expect(diff.priceChanged[0]?.livePrice).toBe(120);
      expect(diff.unchanged).toHaveLength(0);
    });

    it('treats just-above-tolerance differences as priceChanged', () => {
      const items = [makeItem({ productId: 'p1', unitPrice: 100 })];
      // 0.02 is strictly greater than the 0.01 tolerance
      const snap = new Map([makeSnap({ productId: 'p1', price: 100.02 })]);
      const diff = diffCartAgainstSnapshot(items, snap);
      expect(diff.priceChanged).toHaveLength(1);
    });
  });

  describe('unavailable bucket', () => {
    it('puts items missing from the snapshot entirely in unavailable', () => {
      const items = [makeItem({ productId: 'p1' })];
      const snap = new Map<string, ProductPriceSnapshot>();
      const diff = diffCartAgainstSnapshot(items, snap);
      expect(diff.unavailable).toHaveLength(1);
      expect(diff.unavailable[0]?.livePrice).toBeNull();
    });

    it('puts items with exists:false in unavailable (deleted product)', () => {
      const items = [makeItem({ productId: 'p1' })];
      const snap = new Map([
        makeSnap({ productId: 'p1', exists: false, price: null as unknown as number }),
      ]);
      const diff = diffCartAgainstSnapshot(items, snap);
      expect(diff.unavailable).toHaveLength(1);
    });

    it('puts items with isActive:false in unavailable (vendor de-listed)', () => {
      const items = [makeItem({ productId: 'p1' })];
      const snap = new Map([makeSnap({ productId: 'p1', isActive: false })]);
      const diff = diffCartAgainstSnapshot(items, snap);
      expect(diff.unavailable).toHaveLength(1);
    });
  });

  describe('mixed cart', () => {
    it('correctly bucketizes a cart with all three categories', () => {
      const items = [
        makeItem({ productId: 'unchanged', unitPrice: 50 }),
        makeItem({ productId: 'changed', unitPrice: 100 }),
        makeItem({ productId: 'gone', unitPrice: 200 }),
      ];
      const snap = new Map([
        makeSnap({ productId: 'unchanged', price: 50 }),
        makeSnap({ productId: 'changed', price: 110 }),
        makeSnap({ productId: 'gone', isActive: false }),
      ]);
      const diff = diffCartAgainstSnapshot(items, snap);
      expect(diff.unchanged.map((i) => i.productId)).toEqual(['unchanged']);
      expect(diff.priceChanged.map((e) => e.item.productId)).toEqual(['changed']);
      expect(diff.unavailable.map((e) => e.item.productId)).toEqual(['gone']);
    });
  });

  it('PRICE_TOLERANCE matches the RPC contract exactly', () => {
    // The RPC migration 036 uses `ABS(client_price - db_price) > 0.01`.
    // If this constant ever changes, the dialog and the RPC desync.
    expect(PRICE_TOLERANCE).toBe(0.01);
  });
});

describe('hasDrift', () => {
  it('returns false when both bad buckets are empty', () => {
    expect(
      hasDrift({ unchanged: [makeItem()], priceChanged: [], unavailable: [] }),
    ).toBe(false);
  });

  it('returns true when priceChanged is non-empty', () => {
    expect(
      hasDrift({
        unchanged: [],
        priceChanged: [{ item: makeItem(), livePrice: 200 }],
        unavailable: [],
      }),
    ).toBe(true);
  });

  it('returns true when unavailable is non-empty', () => {
    expect(
      hasDrift({
        unchanged: [],
        priceChanged: [],
        unavailable: [{ item: makeItem(), livePrice: null }],
      }),
    ).toBe(true);
  });
});
