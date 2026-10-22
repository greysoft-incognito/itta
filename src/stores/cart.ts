// Marketplace cart, server-persisted (GET/POST/PATCH/DELETE /me/cart) with an
// optimistic local mirror for instant UI. Persists to localStorage via
// pinia-persist so the cart survives reloads and offline use; on init/login call
// `hydrate()` to reconcile with the server. Lines key by the product id plus a
// canonical form of the variant payload, so the same product in two different
// variants counts as two lines.

import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { cartApi, type ServerCart } from '@/services/api/cart';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';
import type { MarketProduct } from '@/types/domain';

export interface CartLine {
  /** Stable key for this line, productId + a canonical form of the variant. */
  key: string;
  /** Server cart-item id, once synced (used for update/remove). */
  id?: string;
  productId: string;
  /**
   * The variant EXACTLY as the server expects it (`{ id, size }`), or null.
   * Stored as the real payload rather than a flattened string: the cart used
   * to keep "variantId::size" and ship that composite back as `variant.id`,
   * inventing an id the server never issued, and never matching a server
   * line on rehydrate (which silently dropped the line's snapshot).
   */
  variant: Record<string, unknown> | null;
  qty: number;
  /** Snapshot of the product at add-time so the cart still renders
   *  correctly even if the product is delisted server-side. Carries
   *  just enough fields for the cart sheet to display the line. */
  snapshot: {
    name: string;
    price: number;
    imageUrl?: string;
    swatch: string;
    sellerName: string;
    unit?: string;
    fashionId: MarketProduct['fashionId'];
    kind: MarketProduct['kind'];
  };
}

/** Canonical, order-independent string form of a variant, for deduping only. */
function variantKey(variant: Record<string, unknown> | null | undefined): string {
  if (!variant) return '';
  return Object.keys(variant)
    .sort()
    .map((k) => `${k}:${String(variant[k])}`)
    .join('|');
}

function lineKey(productId: string, variant: Record<string, unknown> | null | undefined): string {
  return `${productId}::${variantKey(variant)}`;
}

export const useCartStore = defineStore(
  'cart',
  () => {
    const lines = ref<CartLine[]>([]);

    const count = computed(() => lines.value.reduce((sum, l) => sum + l.qty, 0));

    const subtotal = computed(() =>
      lines.value.reduce((sum, l) => sum + l.snapshot.price * l.qty, 0),
    );

    function findIndex(key: string): number {
      return lines.value.findIndex((l) => l.key === key);
    }

    /**
     * Replace local lines with the server's truth (ids, quantities), preserving
     * each line's rich display snapshot where we already have one (the server
     * carries only name/price/kind).
     */
    function applyServer(cart: ServerCart) {
      lines.value = cart.items.map((item) => {
        const key = lineKey(item.listingId, item.variant);
        const existing = lines.value.find((l) => l.key === key);
        const snapshot = existing?.snapshot ?? {
          name: item.name ?? '',
          price: item.price,
          swatch: '',
          sellerName: '',
          fashionId: '' as MarketProduct['fashionId'],
          kind: (item.kind as MarketProduct['kind']) ?? 'fabric',
        };
        return {
          key,
          id: item.id,
          productId: item.listingId,
          variant: item.variant ?? null,
          qty: item.quantity,
          snapshot,
        };
      });
    }

    /**
     * Run a cart mutation against the server and reconcile.
     *
     * `silent` is for BACKGROUND work only (hydrate). Every other call here
     * is user-initiated, and swallowing those failures left the local cart
     * holding lines the server had rejected, a phantom item that survived
     * all the way to checkout. On failure say so once (deduped) and pull the
     * server's truth back so local state cannot drift.
     */
    function sync(method: PromiseLike<ServerCart>, opts: { silent?: boolean; copy?: string } = {}) {
      if (!useAuthStore().isAuthenticated) return;
      Promise.resolve(method)
        .then(applyServer)
        .catch((err) => {
          if (opts.silent) return;
          toastUserError(
            useUiStore(),
            err,
            opts.copy ?? 'Could not update your cart.',
            'cart:sync',
          );
          // Reconcile: whatever the server actually holds becomes local truth.
          Promise.resolve(cartApi.get())
            .then(applyServer)
            .catch(() => undefined);
        });
    }

    /**
     * Pull the server cart and reconcile (call on app init / after login).
     * Background refresh, so failures stay silent and last good data stands.
     */
    function hydrate() {
      sync(cartApi.get(), { silent: true });
    }

    function add(product: MarketProduct, qty = 1, variant: Record<string, unknown> | null = null) {
      const key = lineKey(product.id, variant);
      const i = findIndex(key);
      if (i >= 0) {
        lines.value[i]!.qty += qty;
      } else {
        lines.value.push({
          key,
          productId: product.id,
          variant,
          qty,
          snapshot: {
            name: product.name,
            price: product.price,
            imageUrl: product.imageUrl,
            swatch: product.swatch,
            sellerName: product.sellerName,
            unit: product.unit,
            fashionId: product.fashionId,
            kind: product.kind,
          },
        });
      }
      sync(cartApi.addItem(product.id, qty, variant), { copy: 'Could not add that to your cart.' });
    }

    function updateQty(key: string, qty: number) {
      const i = findIndex(key);
      if (i < 0) return;
      const line = lines.value[i]!;
      if (qty <= 0) {
        lines.value.splice(i, 1);
        if (line.id) sync(cartApi.removeItem(line.id), { copy: 'Could not remove that item.' });
        return;
      }
      line.qty = qty;
      if (line.id) sync(cartApi.updateItem(line.id, qty), { copy: 'Could not update that item.' });
    }

    function remove(key: string) {
      const i = findIndex(key);
      if (i < 0) return;
      const line = lines.value[i]!;
      lines.value.splice(i, 1);
      if (line.id) sync(cartApi.removeItem(line.id), { copy: 'Could not remove that item.' });
    }

    function clear() {
      lines.value = [];
      sync(cartApi.clear(), { copy: 'Could not empty your cart.' });
    }

    function has(productId: string, variant: Record<string, unknown> | null = null): boolean {
      return findIndex(lineKey(productId, variant)) >= 0;
    }

    return {
      lines,
      count,
      subtotal,
      add,
      updateQty,
      remove,
      clear,
      has,
      hydrate,
    };
  },
  {
    persist: {
      // v2: lines carry the real `variant` payload instead of a flattened
      // `variantId` composite. A v1 cart cannot be migrated safely (the
      // composite cannot be split back apart), so the key is bumped.
      key: 'itta.cart.v2',
    },
  },
);
