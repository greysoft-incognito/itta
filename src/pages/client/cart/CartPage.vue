<script setup lang="ts">
// Cart review + bulk checkout. Pulls lines from the local cart store
// (src/stores/cart.ts), lets the user edit quantities or remove items,
// shows a running subtotal, then hands off to useMarketCheckout for
// the address sheet + Paystack flow. Same flow MarketProductDetailPage
// uses, just with N items instead of 1.
//
// Fabric kind: the per-product flow ships the fabric to a chosen
// tailor. The cart can't sensibly ask "ship to which tailor?" per
// fabric without becoming a wizard, so the cart only supports
// ready-made + accessory checkouts. Fabrics in the cart render with a
// hint pointing the user to the product detail page.
defineOptions({ name: 'CartPage' });
import { computed, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AddressSelectSheet from '@/components/commerce/AddressSelectSheet.vue';
import { useCartStore, type CartLine } from '@/stores/cart';
import { useMarketCheckout } from '@/composables/useMarketCheckout';
import { useUiStore } from '@/stores/ui';
import { formatNaira, formatNairaParts } from '@/utils/format';

const router = useRouter();
const cart = useCartStore();
const ui = useUiStore();
const { busy, buy } = useMarketCheckout();

const showAddressSheet = ref(false);

// Fabrics need a per-line "ship to tailor" choice the cart can't
// reasonably collect inline. Surface a hint, and exclude them from
// the bulk-checkout payload so the user gets routed to the product
// page for those.
const fabricLines = computed(() => cart.lines.filter((l) => l.snapshot.kind === 'fabric'));
const checkoutable = computed(() => cart.lines.filter((l) => l.snapshot.kind !== 'fabric'));

const checkoutableSubtotal = computed(() =>
  checkoutable.value.reduce((sum, l) => sum + l.snapshot.price * l.qty, 0),
);
const subtotalParts = computed(() => formatNairaParts(checkoutableSubtotal.value));

function lineSubtotal(line: CartLine): string {
  return formatNaira(line.snapshot.price * line.qty);
}

function dec(line: CartLine) {
  cart.updateQty(line.key, line.qty - 1);
}
function inc(line: CartLine) {
  if (line.qty >= 99) return;
  cart.updateQty(line.key, line.qty + 1);
}
function remove(line: CartLine) {
  cart.remove(line.key);
}

function openCheckout() {
  if (!checkoutable.value.length) {
    ui.toast('Open a fabric from its product page to ship it to a tailor.', 'info');
    return;
  }
  showAddressSheet.value = true;
}

function openLine(line: CartLine) {
  void router.push(`/marketplace/${line.productId}`);
}

async function startCheckout(addressId: string) {
  showAddressSheet.value = false;
  const placed = await buy({
    items: checkoutable.value.map((l) => ({
      listingId: l.productId,
      quantity: l.qty,
      // The line's own variant payload, the same shape the product page
      // sends on a direct buy. This used to ship the dedupe key, which
      // handed the server a variant id it had never issued.
      variant: l.variant,
    })),
    addressId,
  });
  // Clear ONLY the lines that became an order (fabric lines stay). A
  // failed checkout keeps the cart intact, wiping it on failure lost
  // the user's whole cart for nothing.
  if (!placed) return;
  for (const l of [...checkoutable.value]) {
    cart.remove(l.key);
  }
}
</script>

<template>
  <!-- Sticky header. Nested page → keep the back arrow. -->
  <header class="sticky top-0 z-30 bg-white/95 backdrop-blur-md px-5 py-3 flex items-center">
    <BackButton fallback="/marketplace" />
    <h1 class="flex-1 text-center text-base font-bold text-cui-ink">Cart</h1>
    <span
      v-if="cart.count > 0"
      class="text-xs font-medium text-cui-mute tabular-nums"
    >
      {{ cart.count }} item{{ cart.count === 1 ? '' : 's' }}
    </span>
    <span v-else class="w-9 h-9" />
  </header>

  <!-- Empty state -->
  <section v-if="!cart.lines.length" class="bg-white">
    <AppEmptyState
      icon="orders"
      title="Your cart is empty"
      body="Browse the marketplace and tap Add to cart on a product to start a checkout."
    >
      <RouterLink
        to="/marketplace"
        class="text-sm font-bold text-cui-accent underline hover:text-cui-accent-deep"
      >
        Browse marketplace →
      </RouterLink>
    </AppEmptyState>
  </section>

  <!-- Lines + subtotal -->
  <template v-else>
    <section class="bg-white">
      <ul class="fade-divide-y">
        <li
          v-for="line in cart.lines"
          :key="line.key"
          class="px-5 py-3.5 flex items-start gap-3"
        >
          <button
            type="button"
            class="w-16 h-16 rounded-lg overflow-hidden bg-cui-panel shrink-0 relative cursor-pointer"
            aria-label="Open product"
            @click="openLine(line)"
          >
            <img
              v-if="line.snapshot.imageUrl"
              :src="line.snapshot.imageUrl"
              :alt="line.snapshot.name"
              class="absolute inset-0 w-full h-full object-cover"
            />
            <div
              class="absolute inset-0 mix-blend-multiply opacity-30"
              :style="{ background: line.snapshot.swatch }"
            />
          </button>

          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-cui-ink truncate" :title="line.snapshot.name">
              {{ line.snapshot.name }}
            </div>
            <div class="text-xs text-cui-mute truncate mt-px">
              {{ line.snapshot.sellerName }}
            </div>
            <div class="text-xs text-cui-mute mt-px">
              {{ formatNaira(line.snapshot.price) }}<span v-if="line.snapshot.unit"> / {{ line.snapshot.unit }}</span>
            </div>

            <!-- Qty stepper + line total + remove -->
            <div class="flex items-center justify-between mt-2 gap-2">
              <div class="inline-flex items-center border border-cui-line rounded-full">
                <button
                  type="button"
                  class="w-8 h-8 grid place-items-center text-cui-ink disabled:opacity-40"
                  :disabled="line.qty <= 1"
                  aria-label="Decrease quantity"
                  @click="dec(line)"
                >
                  −
                </button>
                <span class="px-2 text-sm font-bold text-cui-ink tabular-nums">{{ line.qty }}</span>
                <button
                  type="button"
                  class="w-8 h-8 grid place-items-center text-cui-ink disabled:opacity-40"
                  :disabled="line.qty >= 99"
                  aria-label="Increase quantity"
                  @click="inc(line)"
                >
                  +
                </button>
              </div>
              <span class="text-sm font-bold text-cui-ink tabular-nums">
                {{ lineSubtotal(line) }}
              </span>
            </div>
            <button
              type="button"
              class="text-xs font-semibold text-cui-err hover:underline mt-1.5"
              @click="remove(line)"
            >
              Remove
            </button>
          </div>
        </li>
      </ul>
    </section>

    <!-- Fabric hint. The cart can't bulk-checkout fabrics because the
         per-line "ship to tailor" choice isn't sensible inline. -->
    <section
      v-if="fabricLines.length"
      class="bg-cui-warn/10 px-5 py-3 mt-2 flex items-start gap-3"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-5 h-5 stroke-cui-warn fill-none flex-shrink-0 mt-0.5"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <div class="text-xs text-cui-body leading-snug">
        {{ fabricLines.length }} fabric item{{ fabricLines.length === 1 ? '' : 's' }} need to
        ship to a tailor. Open the product page to choose your tailor and pay separately -
        these won't be included in the bulk checkout below.
      </div>
    </section>

    <!-- Subtotal strip. Sits above the action bar so the user sees what
         they're about to pay before tapping checkout. -->
    <section class="bg-white px-5 py-4 mt-2">
      <dl class="grid gap-1.5 text-sm">
        <div class="flex justify-between text-cui-body">
          <dt>
            Subtotal <span class="text-xs text-cui-mute">({{ checkoutable.length }} item{{ checkoutable.length === 1 ? '' : 's' }})</span>
          </dt>
          <dd class="font-semibold tabular-nums">{{ formatNaira(checkoutableSubtotal) }}</dd>
        </div>
        <div class="text-xs text-cui-mute leading-snug">
          Shipping and any discounts will apply at checkout.
        </div>
      </dl>
    </section>

    <BottomActionBar>
      <button
        type="button"
        class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-cui-accent text-white text-sm font-bold transition-colors hover:bg-cui-accent-deep disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="!checkoutable.length || busy"
        @click="openCheckout"
      >
        <span v-if="busy">Placing order…</span>
        <template v-else>
          Checkout
          <span class="inline-flex items-baseline gap-0.5 ml-1">
            <span class="text-[11px]">{{ subtotalParts.symbol }}</span>
            <span class="tabular-nums">{{ subtotalParts.amount }}</span>
          </span>
        </template>
      </button>
    </BottomActionBar>

    <AddressSelectSheet v-model="showAddressSheet" @select="startCheckout" />
  </template>
</template>
