import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandStorage } from '~/lib/storage';
import { CartItem } from '~/types/models';
import * as Crypto from 'expo-crypto';
import type { CartPriceDiff } from '~/utils/cartPriceDiff';

const CART_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

type CartState = {
  householdId: string | null;
  vendorId: string | null;
  vendorName: string | null;
  items: CartItem[];
  idempotencyKey: string | null;
  lastModified: number;
  addItem: (householdId: string, vendorId: string, vendorName: string, item: CartItem) => boolean;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  /**
   * Returns the current idempotency key, generating one if missing.
   * The key is bound to the cart's lifetime: created when the cart becomes
   * non-empty, persisted across app restarts, and cleared on clearCart() or
   * when the last item is removed. This guarantees that retries of the same
   * cart hit the RPC's FOR UPDATE dedup, while a fresh cart always gets a
   * fresh key.
   */
  ensureIdempotencyKey: () => string;
  /**
   * Apply authoritative price updates from a pre-flight snapshot. Called
   * after the user accepts price changes in the PriceUpdateDialog. Immutable
   * update; leaves the idempotency key intact (same cart, same key).
   *
   * NOTE: prefer `applyDiff()` when you need to apply both price updates AND
   * remove unavailable items in one transaction. This method is kept for
   * backwards compatibility and for the (rare) case where you only have
   * price updates and no removals.
   */
  applyPriceUpdates: (updates: ReadonlyArray<{ productId: string; newPrice: number }>) => void;
  /**
   * Atomically apply a CartPriceDiff: update prices for changed items and
   * remove unavailable items in a SINGLE set() call. Replaces the previous
   * orchestration in checkout that did `applyPriceUpdates(...)` followed by
   * N × `removeItem(...)`, which fired multiple set() calls and required
   * `useCartStore.getState().items` to read fresh state between them.
   *
   * Semantics:
   *   - `diff.priceChanged[i].livePrice` becomes the new unitPrice for that item
   *   - `diff.unavailable[i].item.productId` is removed from items
   *   - `diff.unchanged` is left alone
   *   - If the cart becomes empty as a result of removals, the idempotency
   *     key is cleared (matching removeItem's last-item semantics — a
   *     subsequent add starts a logically new cart with a fresh key)
   *   - Otherwise, the idempotency key is preserved (same cart = same key)
   *
   * Closes architecture finding R2 in docs/audit-2026-04-07.md.
   */
  applyDiff: (diff: CartPriceDiff) => void;
  getTotal: () => number;
  getItemCount: () => number;
  isExpired: () => boolean;
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      householdId: null,
      vendorId: null,
      vendorName: null,
      items: [],
      idempotencyKey: null,
      lastModified: 0,

      addItem: (householdId, vendorId, vendorName, item) => {
        // Vendor scoping check: read once, decide once. The functional
        // set() form below works against the most recent state, so this
        // single early read is the only place we observe state outside
        // the atomic update.
        const snapshot = get();
        const householdChanged =
          snapshot.householdId !== null && snapshot.householdId !== householdId;
        const vendorMismatch =
          !householdChanged && snapshot.vendorId !== null && snapshot.vendorId !== vendorId;
        if (vendorMismatch) {
          return false; // Caller should prompt to clear cart
        }

        // Single atomic update — all branching happens inside the callback,
        // which always sees the latest state. Closes architecture finding R1:
        // the previous version called get() four separate times, opening a
        // window where two fast back-to-back addItem calls could each read
        // the same items array and the second set() would overwrite the
        // first. The functional form serializes correctly under React's
        // update batching.
        set((state) => {
          // If the household just changed, the snapshot we observed above
          // had the OLD household. Discard the old cart in the same update.
          const baseItems = householdChanged ? [] : state.items;
          const baseKey = householdChanged ? null : state.idempotencyKey;

          const existingIndex = baseItems.findIndex(
            (i) => i.productId === item.productId,
          );

          // Generate an idempotency key the moment the cart becomes non-empty.
          // Tied to cart lifetime so retries (and post-crash relaunches)
          // reuse the same key and the RPC's FOR UPDATE dedup catches
          // duplicates. See memory/project_idempotency_lifecycle.md.
          const nextKey = baseKey ?? Crypto.randomUUID();

          let nextItems: CartItem[];
          if (existingIndex >= 0) {
            nextItems = baseItems.map((existing, i) =>
              i === existingIndex
                ? { ...existing, quantity: existing.quantity + item.quantity }
                : existing,
            );
          } else {
            nextItems = [...baseItems, item];
          }

          return {
            householdId,
            vendorId,
            vendorName,
            items: nextItems,
            idempotencyKey: nextKey,
            lastModified: Date.now(),
          };
        });

        return true;
      },

      removeItem: (productId) => {
        const newItems = get().items.filter((i) => i.productId !== productId);
        if (newItems.length === 0) {
          // Last item removed → cart is logically a new cart on next add.
          // Drop the idempotency key so we don't reuse it for an unrelated order.
          set({ householdId: null, vendorId: null, vendorName: null, items: [], idempotencyKey: null });
        } else {
          set({ items: newItems, lastModified: Date.now() });
        }
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }
        set({
          items: get().items.map((i) =>
            i.productId === productId ? { ...i, quantity } : i
          ),
          lastModified: Date.now(),
        });
      },

      clearCart: () => {
        set({ householdId: null, vendorId: null, vendorName: null, items: [], idempotencyKey: null, lastModified: 0 });
      },

      ensureIdempotencyKey: () => {
        const existing = get().idempotencyKey;
        if (existing) return existing;
        const fresh = Crypto.randomUUID();
        set({ idempotencyKey: fresh });
        return fresh;
      },

      applyPriceUpdates: (updates) => {
        if (updates.length === 0) return;
        const updateMap = new Map(updates.map((u) => [u.productId, u.newPrice]));
        set({
          items: get().items.map((item) => {
            const next = updateMap.get(item.productId);
            return next === undefined ? item : { ...item, unitPrice: next };
          }),
          lastModified: Date.now(),
        });
      },

      applyDiff: (diff) => {
        // Build the price-update lookup. priceChanged entries always have
        // a non-null livePrice (the diff function only routes items here
        // if their live price differs from the local price within the
        // RPC's tolerance), but be defensive against bad input.
        const priceMap = new Map<string, number>();
        for (const entry of diff.priceChanged) {
          if (entry.livePrice !== null) {
            priceMap.set(entry.item.productId, entry.livePrice);
          }
        }
        // Build the removal set in O(n) lookup-time form.
        const removeIds = new Set<string>();
        for (const entry of diff.unavailable) {
          removeIds.add(entry.item.productId);
        }

        // Single-pass transformation: filter out removals, then map prices.
        // Crucial: this is one set() call, not N. The previous orchestration
        // in checkout.tsx had to call applyPriceUpdates + N × removeItem and
        // then read fresh state between calls.
        const nextItems = get().items
          .filter((item) => !removeIds.has(item.productId))
          .map((item) => {
            const newPrice = priceMap.get(item.productId);
            return newPrice === undefined ? item : { ...item, unitPrice: newPrice };
          });

        if (nextItems.length === 0) {
          // Mirrors removeItem's last-item semantics: clear the cart and
          // drop the idempotency key so the next add starts a fresh cart.
          set({
            householdId: null,
            vendorId: null,
            vendorName: null,
            items: [],
            idempotencyKey: null,
            lastModified: 0,
          });
          return;
        }

        set({
          items: nextItems,
          lastModified: Date.now(),
        });
      },

      getTotal: () => {
        return get().items.reduce(
          (sum, item) => sum + item.unitPrice * item.quantity,
          0
        );
      },

      getItemCount: () => {
        return get().items.reduce((sum, item) => sum + item.quantity, 0);
      },

      isExpired: () => {
        const { lastModified, items } = get();
        if (items.length === 0) return false;
        return lastModified > 0 && Date.now() - lastModified > CART_TTL_MS;
      },
    }),
    {
      name: 'cart-storage',
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);
