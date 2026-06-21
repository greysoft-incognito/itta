<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { usePagination } from '@/services/alova';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import FabricCardSkeleton from '@/components/skeletons/FabricCardSkeleton.vue';
import { marketApi } from '@/services/api/market';
import { formatNaira } from '@/utils/format';
import { squareImage } from '@/utils/images';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { dayKey } from '@/utils/gamification';
import { filterByContentPref } from '@/utils/content-pref';
import { useAuthStore } from '@/stores/auth';
import type { Client, MarketProduct, MarketKind } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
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

const subCats = computed(() => ['all', ...marketApi.subCategories(kind.value)]);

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

// Bias the rendered grid to the Client's content preference. Filtering
// happens on the unwrapped paginated list; items tagged 'unisex' (or
// untagged) always show. Server may apply the same filter later — at
// which point this pass becomes a noop, which is fine.
const products = computed<MarketProduct[]>(() =>
  filterByContentPref(rawProducts.value ?? [], contentPref.value),
);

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

function openProduct(id: string) {
  void router.push(`/marketplace/${id}`);
}

function kindLabel(k: MarketKind): string {
  return k === 'ready-made' ? 'Ready-made' : k === 'fabric' ? 'Fabric' : 'Accessory';
}
function priceSuffix(p: MarketProduct): string {
  if (p.kind === 'fabric' && p.unit) return `/${p.unit === '5 yards' ? '5 yd' : p.unit}`;
  return '';
}
</script>

<template>
  <HeroShell
    title="Marketplace"
    back-fallback="/client"
    gradient="linear-gradient(155deg, #2A1A08, #1A1008, #0D1B2A)"
  >
    <template #action>
      <button
        class="w-9 h-9 rounded-full bg-white/10 grid place-items-center"
        aria-label="My purchases"
        @click="router.push('/purchases')"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-white fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <path d="M3 6h18" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      </button>
    </template>
    <div class="font-display text-2xl mb-1">Shop Itta</div>
    <div class="text-xs text-gold/70">Ready-made outfits, fabrics &amp; accessories</div>
  </HeroShell>

  <!-- Search -->
  <div class="px-5 pt-4">
    <div
      class="bg-white border-[1.5px] border-line rounded-[14px] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:border-gold transition-colors"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-ink-3 fill-none flex-shrink-0"
        stroke-width="2"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <input
        v-model="search"
        type="search"
        placeholder="Search outfits, fabrics, sellers…"
        class="flex-1 bg-transparent text-sm text-ink-1 placeholder:text-ink-3 focus:outline-none"
      />
    </div>
  </div>

  <!-- Main category segmented control -->
  <div class="flex gap-1.5 px-5 pt-3">
    <button
      v-for="c in mainCats"
      :key="c.key"
      :class="[
        'flex-1 py-2 rounded-btn text-xs font-bold transition-colors border-[1.5px]',
        kind === c.key ? 'bg-navy-1 text-white border-navy-1' : 'bg-white text-ink-2 border-line',
      ]"
      @click="kind = c.key"
    >
      {{ c.label }}
    </button>
  </div>

  <!-- Sub-category chips -->
  <div class="flex gap-2 px-5 py-3 overflow-x-auto no-scrollbar">
    <button
      v-for="sc in subCats"
      :key="sc"
      :class="[
        'px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border transition-colors capitalize',
        category === sc
          ? 'bg-gold text-navy-1 border-gold'
          : 'bg-white text-ink-2 border-line hover:border-gold',
      ]"
      @click="category = sc"
    >
      {{ sc === 'all' ? 'All' : sc }}
    </button>
  </div>

  <!-- Grid -->
  <section class="px-5 pb-8">
    <div v-if="loading" class="grid grid-cols-2 gap-2.5">
      <FabricCardSkeleton v-for="i in 6" :key="i" />
    </div>
    <AppEmptyState
      v-else-if="!products.length"
      icon="fabric"
      title="Nothing here yet"
      body="Try a different category or clear your search."
    />
    <div v-else class="grid grid-cols-2 gap-2.5 stagger">
      <article
        v-for="p in products"
        :key="p.id"
        class="bg-white border border-line rounded-[18px] overflow-hidden cursor-pointer transition-all hover:border-gold hover:scale-[1.02]"
        @click="openProduct(p.id)"
      >
        <div class="h-[150px] relative overflow-hidden bg-warm">
          <img
            :src="p.imageUrl || squareImage(`market-${p.id}`)"
            :alt="p.name"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <div
            class="absolute inset-0 mix-blend-multiply opacity-55"
            :style="{ background: p.swatch }"
          />
          <span
            class="absolute top-2 left-2 text-[8.5px] font-bold text-white bg-navy-1/70 backdrop-blur px-2 py-0.5 rounded-md tracking-wider uppercase z-10"
          >
            {{ kindLabel(p.kind) }}
          </span>
          <span
            class="absolute bottom-1.5 right-2 text-[8px] font-bold text-white/90 bg-navy-1/60 backdrop-blur px-1.5 py-0.5 rounded-md z-10"
          >
            {{ p.fashionId }}
          </span>
        </div>
        <div class="px-3 py-2.5">
          <div class="text-xs font-bold text-ink-1 truncate">{{ p.name }}</div>
          <div class="text-[10px] text-ink-3 truncate mt-0.5">by {{ p.sellerName }}</div>
          <div class="text-xs font-extrabold text-navy-1 mt-1">
            {{ formatNaira(p.price)
            }}<span class="text-[9px] text-ink-3 font-medium">{{ priceSuffix(p) }}</span>
          </div>
        </div>
      </article>
    </div>
    <div v-if="fetching && products.length" class="py-4 text-center text-xs text-ink-3">
      Loading more…
    </div>
    <div ref="sentinel" class="h-px" />
  </section>
</template>
