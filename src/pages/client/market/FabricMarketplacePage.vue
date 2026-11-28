<script setup lang="ts">
// Marketplace, top-level page (bottom-nav surface), so the header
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
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { usePagination } from '@/services/alova';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import ProductCard from '@/components/domain/ProductCard.vue';
import StyleDayBanner from '@/components/domain/StyleDayBanner.vue';
import MarketDiasporaSection from '@/components/domain/MarketDiasporaSection.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconBag from '@/components/icons/IconBag.vue';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';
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
import { useUiStore } from '@/stores/ui';
import { marketImageFor } from '@/utils/images';
import { formatNaira } from '@/utils/format';
import type { Client, MarketProduct, MarketKind } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const cart = useCartStore();
const ui = useUiStore();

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

// The Diaspora section: a sidebar entry that swaps the right-hand pane for
// the designs tailors will sew and ship abroad. It is not a product `kind`
// (those drive the product feed), so it has its own flag.
// `/marketplace?section=diaspora` opens straight into it.
const showDiaspora = ref(route.query.section === 'diaspora');
function pickKind(key: MarketKind | 'all') {
  showDiaspora.value = false;
  kind.value = key;
}

const subCats = computed(() => marketApi.subCategories(kind.value));

// Marquee strap-line items. Short, catchy, Itta-specific. Each item
// pairs a kind (drives the inline icon picked in the template) with a
// short caption. Rotated vertically, one item at a time, via a Vue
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

// New arrivals = the freshest slice of the current filter. Cheap stub -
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
    <!-- Search composer. Tap-through pill that opens the global
         SearchDrawer so the entry experience matches home + feeds. -->
    <button
      type="button"
      class="flex-1 border border-cui-line rounded-[14px] pl-3.5 pr-0.5 py-0.5 flex items-center gap-1.5 hover:border-cui-accent transition-colors text-left"
      @click="ui.openSearch()"
    >
      <span class="text-xs text-cui-mute flex-1 truncate">Search outfits, fabrics, sellers…</span>
      <span
        class="w-8 h-8 rounded-[10px] bg-cui-accent text-white grid place-items-center shrink-0"
      >
        <IconSearch :size="14" />
      </span>
    </button>
    <!-- Cart action. Matches HomeTopBar: naked IconBag + NavCountBadge,
         RouterLink wrapper. Same affordance whether the user is on home
         or in the marketplace. -->
    <RouterLink
      to="/cart"
      class="relative w-9 h-9 grid place-items-center text-cui-ink hover:text-cui-accent transition-colors shrink-0"
      aria-label="Cart"
    >
      <IconBag :size="24" />
      <NavCountBadge :count="cart.count" tone="coral" />
    </RouterLink>
    <NotificationsBell />
  </header>

  <!-- Dodger-blue marquee strap. Vertical carousel, one item at a time,
       sliding up to reveal the next every 3.5s. Fixed-height slot +
       overflow:hidden + .marquee-rise-* Vue Transition produces a clean
       slot-machine rise. -->
  <div class="bg-cui-accent text-white text-xs font-medium overflow-hidden">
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

  <!-- Style Day event banner: discounted styles tailors have opted in to
       sew, with a live countdown. Renders nothing when no event is live. -->
  <StyleDayBanner />

  <!-- Two-pane body. Left sidebar of main categories is sticky under the
       header (top-[60px] ≈ header height). Right pane scrolls naturally
       and stacks: New arrivals → Sub-categories → Product grid. -->
  <div class="flex bg-white">
    <!-- Left: fixed category sidebar. Soft panel shade distinguishes it
         from the right panel (no border, borders are off-limits per
         the surface palette rule). Active item's bg-white visually
         bleeds into the right panel since both surfaces are pure
         white sitting flush. -->
    <!-- iOS Safari has known sticky-jitter on first scroll when the
         sticky element is also a scroll container. The marketplace-sidebar
         class (defined in <style scoped>) forces GPU compositing via
         `transform: translateZ(0)` + `will-change: transform` and enables
         smooth-scroll on the inner overflow. -->
    <aside
      class="marketplace-sidebar w-[88px] shrink-0 sticky top-[60px] self-start max-h-[calc(100vh-60px)] overflow-y-auto bg-cui-panel"
    >
      <button
        v-for="c in mainCats"
        :key="c.key"
        type="button"
        :class="[
          'w-full py-5 px-2 flex flex-col items-center justify-center text-center text-[11px] leading-tight transition-colors',
          kind === c.key && !showDiaspora
            ? 'bg-white text-cui-accent font-bold'
            : 'text-cui-body font-medium hover:bg-white/50',
        ]"
        @click="pickKind(c.key)"
      >
        {{ c.label }}
      </button>
      <!-- Diaspora: its own section of the marketplace, marked with a globe
           so it reads as a different kind of entry from the product types. -->
      <button
        type="button"
        :class="[
          'w-full py-5 px-2 flex flex-col items-center justify-center gap-1 text-center text-[11px] leading-tight transition-colors',
          showDiaspora
            ? 'bg-white text-cui-accent font-bold'
            : 'text-cui-body font-medium hover:bg-white/50',
        ]"
        :aria-pressed="showDiaspora"
        @click="showDiaspora = true"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-current fill-none"
          stroke-width="1.8"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
        </svg>
        Diaspora
      </button>
    </aside>

    <!-- Right, Diaspora section. -->
    <MarketDiasporaSection v-if="showDiaspora" class="flex-1 min-w-0" />

    <!-- Right: scrolling content. Hidden (not unmounted) while the Diaspora
         section is open, so the product feed keeps its place. -->
    <div v-show="!showDiaspora" class="flex-1 min-w-0">
      <!-- New arrivals rail. Mini portrait cards, horizontal scroll.
           Hidden entirely when not loading + no items, so the section
           doesn't leave an orphan heading behind when a filter empties
           the rail. Skeletons hold the slot during initial fetch. -->
      <section v-if="loading || newArrivals.length" class="px-3 pt-4">
        <h3 class="text-sm font-bold text-cui-ink mb-2.5">New arrivals</h3>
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
              <div class="aspect-[3/4] rounded-[6px] overflow-hidden bg-cui-panel">
                <img
                  :src="marketImageFor(p)"
                  :alt="p.name"
                  loading="lazy"
                  class="w-full h-full object-cover"
                />
              </div>
              <div class="text-xs text-cui-ink leading-4 truncate mt-1" :title="p.name">
                {{ p.name }}
              </div>
              <div class="text-xs font-bold text-cui-ink tabular-nums mt-px">
                {{ formatNaira(p.price) }}
              </div>
            </article>
          </template>
        </div>
      </section>

      <!-- Sub-categories. Icon-over-label tiles, 3 across, capped at 8
           with a "View all" 9th tile that toggles inline expansion.
           Generic clothing-tag icon for every sub-cat for now -
           bespoke PNGs (transparent background) drop in later. -->
      <section v-if="subCats.length" class="px-3 pt-4">
        <h3 class="text-sm font-bold text-cui-ink mb-2.5">Browse</h3>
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
                category === sc ? 'text-cui-accent' : 'text-cui-body',
              ]"
            >
              <!-- Placeholder garment-tag icon. Swap for designed PNGs
                   per sub-cat by replacing this <svg> with an <img>. -->
              <svg viewBox="0 0 24 24" class="w-12 h-12" fill="currentColor" aria-hidden="true">
                <path
                  d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Zm-13.5-7.66a1.5 1.5 0 1 0 1.5 1.5 1.5 1.5 0 0 0-1.5-1.5Z"
                  opacity="0.85"
                />
              </svg>
            </span>
            <span
              :class="[
                'text-xs text-center capitalize truncate w-full leading-4 px-0.5',
                category === sc ? 'font-bold text-cui-accent' : 'font-medium text-cui-ink',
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
            <span class="w-14 h-14 rounded-full bg-cui-panel grid place-items-center text-cui-body">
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
            <span class="text-xs font-bold text-cui-ink leading-4">
              {{ showAllSubcats ? 'Show less' : 'View all' }}
            </span>
          </button>
        </div>
      </section>

      <!-- Product grid, 2 flex columns with parity distribution (sidebar
           steals enough width that 3 columns would feel cramped). -->
      <section class="pt-4">
        <h3 class="px-3 text-sm font-bold text-cui-ink mb-2.5 capitalize">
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
</style>
