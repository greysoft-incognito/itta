// Marketplace cart — server-persisted (GET/POST/PATCH/DELETE /me/cart) with an
// optimistic local mirror for instant UI. Persists to localStorage via
// pinia-persist so the cart survives reloads and offline use; on init/login call
// `hydrate()` to reconcile with the server. Lines key by `${productId}::${variantId|''}`
// so the same product with two different variants counts as two lines.

import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { cartApi, type ServerCart } from '@/services/api/cart';
import { useAuthStore } from '@/stores/auth';
import type { MarketProduct } from '@/types/domain';

export interface CartLine {
  /** Stable key for this line — productId + variantId. */
  key: string;
  /** Server cart-item id, once synced (used for update/remove). */
  id?: string;
  productId: string;
  variantId?: string;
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

function lineKey(productId: string, variantId?: string): string {
  return `${productId}::${variantId ?? ''}`;
}

export const useCartStore = defineStore(
  'cart',
  () => {
    const lines = ref<CartLine[]>([]);

    const count = computed(() => lines.value.reduce((sum, l) => sum + l.qty, 0));

    const subtotal = computed(() =>
      lines.value.reduce((sum, l) => sum + l.snapshot.price * l.qty, 0),
    );

    function findIndex(productId: string, variantId?: string): number {
      const k = lineKey(productId, variantId);
      return lines.value.findIndex((l) => l.key === k);
    }

    /**
     * Replace local lines with the server's truth (ids, quantities), preserving
     * each line's rich display snapshot where we already have one (the server
     * carries only name/price/kind).
     */
    function applyServer(cart: ServerCart) {
      lines.value = cart.items.map((item) => {
        const variantId = (item.variant?.id as string | undefined) ?? undefined;
        const existing = lines.value.find(
          (l) => l.productId === item.listingId && l.variantId === variantId,
        );
        const snapshot = existing?.snapshot ?? {
          name: item.name ?? '',
          price: item.price,
          swatch: '',
          sellerName: '',
          fashionId: '' as MarketProduct['fashionId'],
          kind: (item.kind as MarketProduct['kind']) ?? 'fabric',
        };
        return {
          key: lineKey(item.listingId, variantId),
          id: item.id,
          productId: item.listingId,
          variantId,
          qty: item.quantity,
          snapshot,
        };
      });
    }

    /** Run a cart mutation against the server and reconcile, when authenticated. */
    function sync(method: PromiseLike<ServerCart>) {
      if (!useAuthStore().isAuthenticated) return;
      Promise.resolve(method)
        .then(applyServer)
        .catch(() => undefined);
    }

    /** Pull the server cart and reconcile (call on app init / after login). */
    function hydrate() {
      sync(cartApi.get());
    }

    function add(product: MarketProduct, qty = 1, variantId?: string) {
      const i = findIndex(product.id, variantId);
      if (i >= 0) {
        lines.value[i]!.qty += qty;
      } else {
        lines.value.push({
          key: lineKey(product.id, variantId),
          productId: product.id,
          variantId,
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
      sync(cartApi.addItem(product.id, qty, variantId ? { id: variantId } : null));
    }

    function updateQty(productId: string, variantId: string | undefined, qty: number) {
      const i = findIndex(productId, variantId);
      if (i < 0) return;
      const line = lines.value[i]!;
      if (qty <= 0) {
        lines.value.splice(i, 1);
        if (line.id) sync(cartApi.removeItem(line.id));
        return;
      }
      line.qty = qty;
      if (line.id) sync(cartApi.updateItem(line.id, qty));
    }

    function remove(productId: string, variantId?: string) {
      const i = findIndex(productId, variantId);
      if (i < 0) return;
      const line = lines.value[i]!;
      lines.value.splice(i, 1);
      if (line.id) sync(cartApi.removeItem(line.id));
    }

    function clear() {
      lines.value = [];
      sync(cartApi.clear());
    }

    function has(productId: string, variantId?: string): boolean {
      return findIndex(productId, variantId) >= 0;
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
      key: 'itta.cart.v1',
    },
  },
);
