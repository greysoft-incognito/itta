// Marketplace cart — local-only for now (no backend cart endpoint).
// Persists to localStorage via pinia-persist so the user's cart
// survives page reloads. Lines key by `${productId}::${variantId|''}`
// so the same product with two different variants counts as two lines.

import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import type { MarketProduct } from '@/types/domain';

export interface CartLine {
  /** Stable key for this line — productId + variantId. */
  key: string;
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

    const count = computed(() =>
      lines.value.reduce((sum, l) => sum + l.qty, 0),
    );

    const subtotal = computed(() =>
      lines.value.reduce((sum, l) => sum + l.snapshot.price * l.qty, 0),
    );

    function findIndex(productId: string, variantId?: string): number {
      const k = lineKey(productId, variantId);
      return lines.value.findIndex((l) => l.key === k);
    }

    function add(product: MarketProduct, qty = 1, variantId?: string) {
      const i = findIndex(product.id, variantId);
      if (i >= 0) {
        lines.value[i]!.qty += qty;
        return;
      }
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

    function updateQty(productId: string, variantId: string | undefined, qty: number) {
      const i = findIndex(productId, variantId);
      if (i < 0) return;
      if (qty <= 0) {
        lines.value.splice(i, 1);
        return;
      }
      lines.value[i]!.qty = qty;
    }

    function remove(productId: string, variantId?: string) {
      const i = findIndex(productId, variantId);
      if (i >= 0) lines.value.splice(i, 1);
    }

    function clear() {
      lines.value = [];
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
    };
  },
  {
    persist: {
      key: 'itta.cart.v1',
    },
  },
);
