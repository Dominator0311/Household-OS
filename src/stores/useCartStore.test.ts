/**
 * Tests for the cart store's lifecycle. The single most important
 * property under test here is **idempotency-key lifecycle correctness**:
 *
 *   - generated when the cart becomes non-empty
 *   - reused for every subsequent mutation on the same cart
 *   - cleared on clearCart() and on removing the last item
 *   - preserved across applyPriceUpdates (same cart = same key)
 *
 * If any of these properties regress, the place-order RPC's FOR UPDATE
 * dedup stops protecting against duplicate orders. There is no other
 * tripwire for this in the codebase. See:
 * memory/project_idempotency_lifecycle.md
 */

// --- Module mocks ----------------------------------------------------------
// expo-crypto is a native module; provide a deterministic randomUUID.
let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `uuid-${++mockUuidCounter}`),
}));

// react-native-mmkv requires the JSI bridge; replace `~/lib/storage` with
// an in-memory StateStorage that satisfies zustand's persist middleware.
jest.mock('~/lib/storage', () => {
  const store = new Map<string, string>();
  return {
    zustandStorage: {
      getItem: (name: string) => store.get(name) ?? null,
      setItem: (name: string, value: string) => {
        store.set(name, value);
      },
      removeItem: (name: string) => {
        store.delete(name);
      },
    },
    __reset: () => store.clear(),
  };
});

import { useCartStore } from './useCartStore';
import type { CartItem } from '~/types/models';

// --- Helpers ---------------------------------------------------------------
const HOUSEHOLD_A = 'household-a';
const HOUSEHOLD_B = 'household-b';
const VENDOR_X = 'vendor-x';
const VENDOR_Y = 'vendor-y';

function makeItem(productId: string, unitPrice = 100, quantity = 1): CartItem {
  return {
    productId,
    name: `Product ${productId}`,
    unitPrice,
    quantity,
    unit: 'kg',
    imageUrl: null,
    icon: null,
  };
}

function resetStore() {
  mockUuidCounter = 0;
  // Cleanly drop all state — bypass clearCart so the test setup is hermetic.
  useCartStore.setState({
    householdId: null,
    vendorId: null,
    vendorName: null,
    items: [],
    idempotencyKey: null,
    lastModified: 0,
  });
}

beforeEach(() => {
  resetStore();
});

// --- Tests -----------------------------------------------------------------

describe('addItem — vendor scoping and household switching', () => {
  it('returns true when adding the first item', () => {
    const ok = useCartStore
      .getState()
      .addItem(HOUSEHOLD_A, VENDOR_X, 'Vendor X', makeItem('p1'));
    expect(ok).toBe(true);
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it('returns false (and does not add) when switching vendors mid-cart', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    const ok = useCartStore
      .getState()
      .addItem(HOUSEHOLD_A, VENDOR_Y, 'Y', makeItem('p2'));
    expect(ok).toBe(false);
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().vendorId).toBe(VENDOR_X);
  });

  it('clears the cart when household changes', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    useCartStore.getState().addItem(HOUSEHOLD_B, VENDOR_Y, 'Y', makeItem('p2'));
    const state = useCartStore.getState();
    expect(state.householdId).toBe(HOUSEHOLD_B);
    expect(state.vendorId).toBe(VENDOR_Y);
    expect(state.items).toHaveLength(1);
    expect(state.items[0]?.productId).toBe('p2');
  });

  it('merges quantities when re-adding the same product', () => {
    useCartStore
      .getState()
      .addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1', 100, 2));
    useCartStore
      .getState()
      .addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1', 100, 3));
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0]?.quantity).toBe(5);
  });

  // Regression test for architecture finding R1: synchronous back-to-back
  // addItem calls must both land. The previous implementation called get()
  // four times across the function body — a fast double-tap could have
  // both invocations read the same items array and the second set() would
  // overwrite the first. The functional set form fixes this by always
  // operating against the current state inside the update callback.
  it('preserves both items when two different products are added back-to-back', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p2'));
    const items = useCartStore.getState().items;
    expect(items).toHaveLength(2);
    expect(items.map((i) => i.productId).sort()).toEqual(['p1', 'p2']);
  });

  it('preserves the idempotency key across back-to-back adds (R1 regression)', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    const firstKey = useCartStore.getState().idempotencyKey;
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p2'));
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p3'));
    expect(useCartStore.getState().idempotencyKey).toBe(firstKey);
    expect(useCartStore.getState().items).toHaveLength(3);
  });
});

describe('idempotency key lifecycle (load-bearing)', () => {
  it('generates a key on the first addItem', () => {
    expect(useCartStore.getState().idempotencyKey).toBeNull();
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    expect(useCartStore.getState().idempotencyKey).toBe('uuid-1');
  });

  it('REUSES the same key on subsequent addItems (the dedup property)', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    const firstKey = useCartStore.getState().idempotencyKey;
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p2'));
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p3'));
    expect(useCartStore.getState().idempotencyKey).toBe(firstKey);
  });

  it('reuses the same key when merging quantities', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    const firstKey = useCartStore.getState().idempotencyKey;
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    expect(useCartStore.getState().idempotencyKey).toBe(firstKey);
  });

  it('ensureIdempotencyKey returns existing key when present', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    const stored = useCartStore.getState().idempotencyKey;
    expect(useCartStore.getState().ensureIdempotencyKey()).toBe(stored);
  });

  it('ensureIdempotencyKey generates one when called on an empty cart', () => {
    expect(useCartStore.getState().idempotencyKey).toBeNull();
    const key = useCartStore.getState().ensureIdempotencyKey();
    expect(key).toBe('uuid-1');
    expect(useCartStore.getState().idempotencyKey).toBe('uuid-1');
  });

  it('clears the key when clearCart is called', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    useCartStore.getState().clearCart();
    expect(useCartStore.getState().idempotencyKey).toBeNull();
  });

  it('clears the key when removing the LAST item', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    useCartStore.getState().removeItem('p1');
    expect(useCartStore.getState().idempotencyKey).toBeNull();
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it('preserves the key when removing a NON-last item', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p2'));
    const key = useCartStore.getState().idempotencyKey;
    useCartStore.getState().removeItem('p1');
    expect(useCartStore.getState().idempotencyKey).toBe(key);
    expect(useCartStore.getState().items).toHaveLength(1);
  });

  it('a new cart after clearCart gets a FRESH key', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    const firstKey = useCartStore.getState().idempotencyKey;
    useCartStore.getState().clearCart();
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p2'));
    const secondKey = useCartStore.getState().idempotencyKey;
    expect(secondKey).not.toBeNull();
    expect(secondKey).not.toBe(firstKey);
  });
});

describe('updateQuantity', () => {
  it('updates quantity for an existing item', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    useCartStore.getState().updateQuantity('p1', 5);
    expect(useCartStore.getState().items[0]?.quantity).toBe(5);
  });

  it('removes the item (and clears key) when quantity drops to 0', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    useCartStore.getState().updateQuantity('p1', 0);
    expect(useCartStore.getState().items).toHaveLength(0);
    expect(useCartStore.getState().idempotencyKey).toBeNull();
  });
});

describe('applyPriceUpdates', () => {
  it('mutates only the listed prices and preserves the idempotency key', () => {
    useCartStore
      .getState()
      .addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1', 100));
    useCartStore
      .getState()
      .addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p2', 200));
    const key = useCartStore.getState().idempotencyKey;

    useCartStore
      .getState()
      .applyPriceUpdates([{ productId: 'p1', newPrice: 150 }]);

    const items = useCartStore.getState().items;
    expect(items.find((i) => i.productId === 'p1')?.unitPrice).toBe(150);
    expect(items.find((i) => i.productId === 'p2')?.unitPrice).toBe(200);
    // Critical: same cart = same key, even after a price refresh.
    expect(useCartStore.getState().idempotencyKey).toBe(key);
  });

  it('is a no-op when given an empty update list', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    const before = useCartStore.getState().items;
    useCartStore.getState().applyPriceUpdates([]);
    expect(useCartStore.getState().items).toEqual(before);
  });
});

describe('applyDiff (atomic price update + removal)', () => {
  // Helper to build a CartPriceDiff fixture without importing the
  // production diff function (these tests should not depend on the
  // utils/cartPriceDiff implementation — that has its own test file).
  function makeDiff(
    overrides: Partial<{
      unchanged: CartItem[];
      priceChanged: Array<{ item: CartItem; livePrice: number }>;
      unavailable: Array<{ item: CartItem; livePrice: number | null }>;
    }> = {},
  ) {
    return {
      unchanged: overrides.unchanged ?? [],
      priceChanged: overrides.priceChanged ?? [],
      unavailable: overrides.unavailable ?? [],
    };
  }

  it('updates prices for changed items and preserves the idempotency key', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1', 100));
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p2', 200));
    const key = useCartStore.getState().idempotencyKey;

    useCartStore.getState().applyDiff(
      makeDiff({
        priceChanged: [{ item: makeItem('p1', 100), livePrice: 150 }],
      }),
    );

    const items = useCartStore.getState().items;
    expect(items.find((i) => i.productId === 'p1')?.unitPrice).toBe(150);
    expect(items.find((i) => i.productId === 'p2')?.unitPrice).toBe(200);
    expect(useCartStore.getState().idempotencyKey).toBe(key);
  });

  it('removes unavailable items and preserves the key when cart still has items', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p2'));
    const key = useCartStore.getState().idempotencyKey;

    useCartStore.getState().applyDiff(
      makeDiff({
        unavailable: [{ item: makeItem('p1'), livePrice: null }],
      }),
    );

    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(items[0]?.productId).toBe('p2');
    expect(useCartStore.getState().idempotencyKey).toBe(key);
  });

  it('clears the cart AND the idempotency key when every item is unavailable', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1'));
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p2'));

    useCartStore.getState().applyDiff(
      makeDiff({
        unavailable: [
          { item: makeItem('p1'), livePrice: null },
          { item: makeItem('p2'), livePrice: null },
        ],
      }),
    );

    const state = useCartStore.getState();
    expect(state.items).toHaveLength(0);
    expect(state.idempotencyKey).toBeNull();
    expect(state.householdId).toBeNull();
    expect(state.vendorId).toBeNull();
  });

  it('applies price updates and removals in one transition (mixed diff)', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1', 100));
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p2', 200));
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p3', 300));
    const key = useCartStore.getState().idempotencyKey;

    useCartStore.getState().applyDiff(
      makeDiff({
        priceChanged: [{ item: makeItem('p2', 200), livePrice: 250 }],
        unavailable: [{ item: makeItem('p1'), livePrice: null }],
      }),
    );

    const items = useCartStore.getState().items;
    expect(items).toHaveLength(2);
    expect(items.find((i) => i.productId === 'p1')).toBeUndefined();
    expect(items.find((i) => i.productId === 'p2')?.unitPrice).toBe(250);
    expect(items.find((i) => i.productId === 'p3')?.unitPrice).toBe(300);
    expect(useCartStore.getState().idempotencyKey).toBe(key);
  });

  it('is safe to call with an entirely empty diff', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1', 100));
    const before = useCartStore.getState();
    useCartStore.getState().applyDiff(makeDiff());
    const after = useCartStore.getState();
    expect(after.items).toEqual(before.items);
    expect(after.idempotencyKey).toBe(before.idempotencyKey);
  });

  it('skips priceChanged entries with null livePrice (defensive)', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1', 100));
    useCartStore.getState().applyDiff({
      unchanged: [],
      priceChanged: [{ item: makeItem('p1', 100), livePrice: null }],
      unavailable: [],
    });
    // Bad input is ignored, original price preserved.
    expect(useCartStore.getState().items[0]?.unitPrice).toBe(100);
  });
});

describe('getTotal / getItemCount', () => {
  it('computes line totals correctly', () => {
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p1', 100, 2));
    useCartStore.getState().addItem(HOUSEHOLD_A, VENDOR_X, 'X', makeItem('p2', 50, 3));
    expect(useCartStore.getState().getTotal()).toBe(2 * 100 + 3 * 50);
    expect(useCartStore.getState().getItemCount()).toBe(5);
  });
});
