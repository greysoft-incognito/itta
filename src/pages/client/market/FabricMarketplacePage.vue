<script setup lang="ts">
// Marketplace — top-level page (bottom-nav surface), so the header
// carries no back arrow per the no-back-on-top-level rule.
//
// Layout: sticky search header → dodger-blue marquee → two-pane body.
// The two-pane body has a fixed left sidebar of main categories that
// stays pinned under the header as the user scrolls, and a right
// content pane that stacks: "New arrivals" rail → sub-category mini
// tiles → infinite-scroll product grid (2 columns, parity-split via
// splitByParity so paginated appends never displace existing cards).
defineOptions({ name: 'FabricMarketplacePage' });
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { usePagination } from '@/services/alova';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import ProductCard from '@/components/domain/ProductCard.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import NotificationsBell from '@/components/layout/NotificationsBell.vue';
import Icon from '@/components/icons/Icon.vue';
import type { IconName } from '@/components/icons/Icon.vue';
import { marketApi } from '@/services/api/market';
import { splitByParity } from '@/utils/feed-layout';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { dayKey } from '@/utils/gamification';
import { filterByContentPref } from '@/utils/content-pref';
import { useAuthStore } from '@/stores/auth';
import { useCartStore } from '@/stores/cart';
import { marketImageFor } from '@/utils/images';
import { formatNaira } from '@/utils/format';
import type { Client, MarketProduct, MarketKind } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();

// Coral pulse on the cart badge whenever the line count ticks up — gives
// the "added to cart" action a quick visual ack from the header.
const cartPulse = ref(false);
let pulseTimer: ReturnType<typeof setTimeout> | null = null;
watch(
  () => cart.count,
  (next, prev) => {
    if (next > (prev ?? 0)) {
      cartPulse.value = true;
      if (pulseTimer) clearTimeout(pulseTimer);
      pulseTimer = setTimeout(() => {
        cartPulse.value = false;
      }, 600);
    }
  },
);
const { track } = useGamificationTracker();

// Client content preference biases the grid toward female / male / all.
const contentPref = computed(() => (auth.user as Client | null)?.contentGender ?? 'all');

const search = ref('');
const kind = ref<MarketKind | 'all'>('all');
const category = ref<string>(<never>route.query.category ?? 'all');

const mainCats: { key: MarketKind | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'ready-made', label: 'Ready-made' },
  { key: 'fabric', label: 'Fabrics' },
  { key: 'accessory', label: 'Accessories' },
];

const subCats = computed(() => marketApi.subCategories(kind.value));

// Marquee strap-line items. Short, catchy, Itta-specific. Each item
// pairs a kind (drives the inline icon picked in the template) with a
// short caption. Rotated vertically — one item at a time — via a Vue
// Transition + setInterval.
const marqueeItems: { icon: IconName; text: string }[] = [
  { icon: 'truck', text: 'Free delivery on your first order' },
  { icon: 'fire', text: 'Up to 50% off Aso-Oke this week' },
  { icon: 'bolt', text: 'Same-day shipping in Lagos' },
  { icon: 'check-circle', text: 'Verified Naija shops only' },
  { icon: 'star-points', text: 'Curated by Itta editors' },
];
const currentMarqueeIdx = ref(0);
let marqueeTimer = 0;
onMounted(() => {
  marqueeTimer = window.setInterval(() => {
    currentMarqueeIdx.value = (currentMarqueeIdx.value + 1) % marqueeItems.length;
  }, 3500);
});
onBeforeUnmount(() => {
  if (marqueeTimer) window.clearInterval(marqueeTimer);
});

// Paginated grid (infinite scroll); re-paginates from page 1 when filters/search change.
const {
  data: rawProducts,
  loading,
  page,
  isLastPage,
  fetching,
} = usePagination(
  (page, pageSize) =>
    marketApi.list({
      kind: kind.value,
      category: category.value,
      search: search.value || undefined,
      page,
      perPage: pageSize,
    }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    append: true,
    initialPageSize: 12,
    watchingStates: [kind, category, search],
  },
);

// Bias the rendered grid to the Client's content preference.
const products = computed<MarketProduct[]>(() =>
  filterByContentPref(rawProducts.value ?? [], contentPref.value),
);

// New arrivals = the freshest slice of the current filter. Cheap stub —
// in future this becomes a dedicated `marketApi.newArrivals()` call so it
// stays stable as the user paginates the main grid.
const newArrivals = computed(() => products.value.slice(0, 8));

const canLoadMore = computed(() => !isLastPage.value && !fetching.value);
const { sentinel } = useInfiniteScroll(() => {
  page.value += 1;
}, canLoadMore);

onMounted(() => {
  track('marketplace-viewed', {
    forRole: 'client',
    key: `marketplace-${dayKey(Date.now())}`,
  });
});
// Reset sub-category when switching main category
watch(kind, () => {
  category.value = 'all';
});

const columns = computed(() => splitByParity(products.value));

// Sub-category tile load-out. Show 8 + a "View all" tile; tapping
// "View all" expands inline to show every sub-cat. Toggle back via the
// last tile (which becomes "Show less" once expanded).
const showAllSubcats = ref(false);
// 2 rows × 3 columns = 6 tiles. The 6th is the "View all" toggle, so
// 5 actual sub-categories peek before expansion.
const SUBCAT_PEEK = 5;
const visibleSubCats = computed(() =>
  showAllSubcats.value ? subCats.value : subCats.value.slice(0, SUBCAT_PEEK),
);
const subcatHasOverflow = computed(() => subCats.value.length > SUBCAT_PEEK);

function openProduct(id: string) {
  void router.push(`/marketplace/${id}`);
}
</script>

<template>
  <!-- Header. Top-level page: no back arrow. Compact outline-only
       search composer (no fill, just border) + a naked purchases
       icon (no chip background). -->
  <header class="sticky top-0 z-40 bg-white px-5 py-3 flex items-center gap-2.5">
    <div
      class="flex-1 border border-line rounded-[14px] pl-3.5 pr-0.5 py-0.5 flex items-center gap-1.5 focus-within:border-gold transition-colors"
    >
      <input
        v-model="search"
        type="search"
        placeholder="Search outfits, fabrics, sellers…"
        class="flex-1 min-w-0 bg-transparent text-xs text-ink-1 placeholder:text-ink-3 focus:outline-none"
      />
      <span
        class="w-8 h-8 rounded-[10px] bg-navy-1 text-white grid place-items-center shrink-0"
      >
        <IconSearch :size="14" />
      </span>
    </div>
    <!-- Cart icon with count badge. Naked icon (no chip background)
         per the no-background-on-icon-buttons rule. The Purchases
         history lives on the user's profile, not here. -->
    <button
      type="button"
      class="relative w-8 h-8 grid place-items-center text-navy-1 shrink-0"
      aria-label="Cart"
      @click="router.push('/cart')"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-6 h-6 stroke-current fill-none"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
      </svg>
      <span
        v-if="cart.count > 0"
        :class="[
          'absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-coral text-white text-[9px] font-bold grid place-items-center tabular-nums leading-none',
          cartPulse && 'cart-badge-pulse',
        ]"
      >
        {{ cart.count > 99 ? '99+' : cart.count }}
      </span>
    </button>
    <NotificationsBell />
  </header>

  <!-- Dodger-blue marquee strap. Vertical carousel — one item at a time,
       sliding up to reveal the next every 3.5s. Fixed-height slot +
       overflow:hidden + .marquee-rise-* Vue Transition produces a clean
       slot-machine rise. -->
  <div class="bg-[#1E90FF] text-white text-[12px] font-medium overflow-hidden">
    <div class="relative h-8">
      <Transition name="marquee-rise" mode="out-in">
        <div
          :key="currentMarqueeIdx"
          class="absolute inset-0 flex items-center justify-center px-5 text-center whitespace-nowrap gap-2"
        >
          <Icon :name="marqueeItems[currentMarqueeIdx]!.icon" :size="14" />
          <span>{{ marqueeItems[currentMarqueeIdx]!.text }}</span>
        </div>
      </Transition>
    </div>
  </div>

  <!-- Two-pane body. Left sidebar of main categories is sticky under the
       header (top-[60px] ≈ header height). Right pane scrolls naturally
       and stacks: New arrivals → Sub-categories → Product grid. -->
  <div class="flex bg-white">
    <!-- Left: fixed category sidebar. Soft warm shade distinguishes it
         from the right panel (no border — borders are off-limits per
         the surface palette rule). Active item's bg-white visually
         bleeds into the right panel since both surfaces are pure
         white sitting flush. -->
    <!-- iOS Safari has known sticky-jitter on first scroll when the
         sticky element is also a scroll container. The marketplace-sidebar
         class (defined in <style scoped>) forces GPU compositing via
         `transform: translateZ(0)` + `will-change: transform` and enables
         smooth-scroll on the inner overflow. -->
    <aside
      class="marketplace-sidebar w-[88px] shrink-0 sticky top-[60px] self-start max-h-[calc(100vh-60px)] overflow-y-auto bg-warm/40"
    >
      <button
        v-for="c in mainCats"
        :key="c.key"
        type="button"
        :class="[
          'w-full py-5 px-2 flex flex-col items-center justify-center text-center text-[11px] leading-tight transition-colors',
          kind === c.key
            ? 'bg-white text-navy-1 font-bold'
            : 'text-ink-2 font-medium hover:bg-white/50',
        ]"
        @click="kind = c.key"
      >
        {{ c.label }}
      </button>
    </aside>

    <!-- Right: scrolling content. -->
    <div class="flex-1 min-w-0">
      <!-- New arrivals rail. Mini portrait cards, horizontal scroll.
           Hidden entirely when not loading + no items, so the section
           doesn't leave an orphan heading behind when a filter empties
           the rail. Skeletons hold the slot during initial fetch. -->
      <section v-if="loading || newArrivals.length" class="px-3 pt-4">
        <h3 class="text-[13px] font-bold text-ink-1 mb-2.5">New arrivals</h3>
        <div class="flex gap-2 overflow-x-auto no-scrollbar -mx-3 px-3 pb-1">
          <template v-if="loading && !newArrivals.length">
            <article v-for="i in 5" :key="`na-sk-${i}`" class="shrink-0 w-[96px]">
              <AppSkeleton w="w-full" h="h-[128px]" rounded="md" />
              <AppSkeleton w="w-2/3" h="h-3" class="mt-1.5" />
            </article>
          </template>
          <template v-else>
            <article
              v-for="p in newArrivals"
              :key="`na-${p.id}`"
              class="shrink-0 w-[100px] cursor-pointer"
              @click="openProduct(p.id)"
            >
              <div class="aspect-[3/4] rounded-[6px] overflow-hidden bg-warm">
                <img
                  :src="marketImageFor(p)"
                  :alt="p.name"
                  loading="lazy"
                  class="w-full h-full object-cover"
                />
              </div>
              <div
                class="text-[11px] text-ink-1 leading-tight truncate mt-1"
                :title="p.name"
              >
                {{ p.name }}
              </div>
              <div class="text-[11px] font-bold text-sale tabular-nums mt-px">
                {{ formatNaira(p.price) }}
              </div>
            </article>
          </template>
        </div>
      </section>

      <!-- Sub-categories. Icon-over-label tiles, 3 across, capped at 8
           with a "View all" 9th tile that toggles inline expansion.
           Generic clothing-tag icon for every sub-cat for now —
           bespoke PNGs (transparent background) drop in later. -->
      <section v-if="subCats.length" class="px-3 pt-4">
        <h3 class="text-[13px] font-bold text-ink-1 mb-2.5">Browse</h3>
        <div class="grid grid-cols-3 gap-x-2 gap-y-3">
          <button
            v-for="sc in visibleSubCats"
            :key="sc"
            type="button"
            class="flex flex-col items-center gap-1.5 py-2 transition-transform active:scale-[0.97]"
            @click="category = category === sc ? 'all' : sc"
          >
            <span
              :class="[
                'w-14 h-14 grid place-items-center transition-colors',
                category === sc ? 'text-navy-1' : 'text-ink-2',
              ]"
            >
              <!-- Placeholder garment-tag icon. Swap for designed PNGs
                   per sub-cat by replacing this <svg> with an <img>. -->
              <svg
                viewBox="0 0 24 24"
                class="w-12 h-12"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Zm-13.5-7.66a1.5 1.5 0 1 0 1.5 1.5 1.5 1.5 0 0 0-1.5-1.5Z"
                  opacity="0.85"
                />
              </svg>
            </span>
            <span
              :class="[
                'text-[11px] text-center capitalize truncate w-full leading-tight px-0.5',
                category === sc ? 'font-bold text-navy-1' : 'font-medium text-ink-1',
              ]"
            >
              {{ sc }}
            </span>
          </button>
          <button
            v-if="subcatHasOverflow"
            type="button"
            class="flex flex-col items-center gap-1.5 py-2 transition-transform active:scale-[0.97]"
            @click="showAllSubcats = !showAllSubcats"
          >
            <span class="w-14 h-14 rounded-full bg-warm/70 grid place-items-center text-ink-2">
              <svg
                viewBox="0 0 24 24"
                class="w-6 h-6"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <template v-if="!showAllSubcats">
                  <circle cx="5" cy="12" r="1.5" />
                  <circle cx="12" cy="12" r="1.5" />
                  <circle cx="19" cy="12" r="1.5" />
                </template>
                <template v-else>
                  <polyline points="18 15 12 9 6 15" />
                </template>
              </svg>
            </span>
            <span class="text-[11px] font-bold text-ink-1 leading-tight">
              {{ showAllSubcats ? 'Show less' : 'View all' }}
            </span>
          </button>
        </div>
      </section>

      <!-- Product grid — 2 flex columns with parity distribution (sidebar
           steals enough width that 3 columns would feel cramped). -->
      <section class="pt-4">
        <h3 class="px-3 text-[13px] font-bold text-ink-1 mb-2.5 capitalize">
          {{ category === 'all' ? 'All products' : `In ${category}` }}
        </h3>
        <AppEmptyState
          v-if="!loading && !products.length"
          icon="fabric"
          title="Nothing here yet"
          body="Try a different category or clear your search."
        />
        <div v-else class="px-3 pt-1 pb-5 flex items-start gap-1.5">
          <div class="flex-1 min-w-0">
            <ProductCard v-for="p in columns.left" :key="p.id" :product="p" />
            <template v-if="loading || fetching">
              <article v-for="i in 3" :key="`lsk-${i}`" class="feed-item">
                <AppSkeleton w="w-full" h="aspect-square" rounded="md" />
                <div class="px-0.5 pt-1">
                  <AppSkeleton w="w-3/4" h="h-3" />
                  <AppSkeleton w="w-1/2" h="h-2.5" class="mt-0.5" />
                  <AppSkeleton w="w-1/3" h="h-4" class="mt-1" />
                </div>
              </article>
            </template>
          </div>
          <div class="flex-1 min-w-0">
            <ProductCard v-for="p in columns.right" :key="p.id" :product="p" />
            <template v-if="loading || fetching">
              <article v-for="i in 3" :key="`rsk-${i}`" class="feed-item">
                <AppSkeleton w="w-full" h="aspect-square" rounded="md" />
                <div class="px-0.5 pt-1">
                  <AppSkeleton w="w-3/4" h="h-3" />
                  <AppSkeleton w="w-1/2" h="h-2.5" class="mt-0.5" />
                  <AppSkeleton w="w-1/3" h="h-4" class="mt-1" />
                </div>
              </article>
            </template>
          </div>
        </div>
        <div ref="sentinel" class="h-px" />
      </section>
    </div>
  </div>
</template>

<style scoped>
/* Vertical slot-machine rise for the marquee strap. Out-in mode means
   the old item finishes leaving before the new arrives; the
   translateY(±100%) keeps everything inside the fixed-height slot. */
.marquee-rise-enter-active,
.marquee-rise-leave-active {
  transition:
    opacity 320ms cubic-bezier(0.4, 0, 0.2, 1),
    transform 320ms cubic-bezier(0.4, 0, 0.2, 1);
}
.marquee-rise-enter-from {
  opacity: 0;
  transform: translateY(100%);
}
.marquee-rise-leave-to {
  opacity: 0;
  transform: translateY(-100%);
}

/* iOS Safari sticky workaround. Promoting the sidebar to its own GPU
   layer (translateZ + will-change) prevents the first-scroll jitter
   that ships when a `position: sticky` element is also a scroll
   container. `-webkit-overflow-scrolling: touch` gives the inner
   overflow native inertia on older iOS builds. */
.marketplace-sidebar {
  transform: translateZ(0);
  will-change: transform;
  -webkit-overflow-scrolling: touch;
}

/* Coral pulse on cart badge when a line is added. ~600ms total — long
   enough to register, short enough not to feel like a glitch. */
.cart-badge-pulse {
  animation: cart-badge-pulse 600ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes cart-badge-pulse {
  0%   { transform: scale(1); }
  35%  { transform: scale(1.35); box-shadow: 0 0 0 4px rgba(255, 79, 79, 0.25); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(255, 79, 79, 0); }
}
</style>
