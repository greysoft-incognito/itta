<script setup lang="ts">
// Home "Explore" section — sticky horizontal category chips that snap
// under the home search bar once they hit the top of the viewport, plus
// an infinite-scroll 2-column product grid below. Each chip switches the
// `kind` filter on marketApi.list and resets the paging cursor so the
// grid swaps to that category's products.
//
// Sticky stack: search bar (z-40, top-0) + this chip bar (z-30, top-[60px]).
// 60px is the rendered height of the search bar at the current mobile sizes;
// if the search bar changes height, retune top here.
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { marketApi } from '@/services/api/market';
import { marketImageFor } from '@/utils/images';
import { formatNaira } from '@/utils/format';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import type { MarketKind, MarketProduct } from '@/types/domain';

interface Chip {
  key: string;
  label: string;
  kind?: MarketKind;
}

const CHIPS: Chip[] = [
  { key: 'all', label: 'For you' },
  { key: 'ready-made', label: 'Ready-made', kind: 'ready-made' },
  { key: 'fabric', label: 'Fabrics', kind: 'fabric' },
  { key: 'accessory', label: 'Accessories', kind: 'accessory' },
];

const router = useRouter();
const activeKey = ref<string>('all');
const activeChip = computed<Chip>(() => CHIPS.find((c) => c.key === activeKey.value) ?? CHIPS[0]!);

const items = ref<MarketProduct[]>([]);
const page = ref(1);
const loadingInitial = ref(false);
const loadingMore = ref(false);
const hasMore = ref(true);

async function loadPage() {
  if (loadingMore.value || !hasMore.value) return;
  loadingMore.value = true;
  if (items.value.length === 0) loadingInitial.value = true;
  try {
    const result = await marketApi.list({
      page: page.value,
      perPage: 12,
      kind: activeChip.value.kind,
    });
    items.value.push(...result.data);
    hasMore.value = page.value < result.meta.lastPage;
    page.value += 1;
  } catch {
    // Backend may not have this route yet — stop loading silently rather
    // than spinning forever. The empty state below handles the UX.
    hasMore.value = false;
  } finally {
    loadingMore.value = false;
    loadingInitial.value = false;
  }
}

function resetAndLoad() {
  items.value = [];
  page.value = 1;
  hasMore.value = true;
  void loadPage();
}

watch(activeKey, () => resetAndLoad());

// Infinite scroll: a sentinel at the bottom of the grid triggers the next
// page when it enters the viewport (or comes within 400px of it).
const sentinel = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | null = null;

onMounted(() => {
  void loadPage();
  observer = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting && hasMore.value && !loadingMore.value) {
        void loadPage();
      }
    },
    { rootMargin: '400px' },
  );
  if (sentinel.value) observer.observe(sentinel.value);
});
onUnmounted(() => observer?.disconnect());

function open(p: MarketProduct) {
  void router.push(`/marketplace/${p.id}`);
}
</script>

<template>
  <section class="border-t border-line/60 mt-3">
    <!-- Section heading: sets the rail name before the chips pin -->
    <header class="px-5 pt-5 pb-2 flex items-center justify-between">
      <div>
        <h2 class="font-display text-lg font-extrabold text-ink-1">Explore</h2>
        <p class="text-[11px] text-ink-3 mt-0.5">Hand-picked across the marketplace</p>
      </div>
      <RouterLink to="/marketplace" class="text-[11px] font-bold text-gold-dark">
        All ›
      </RouterLink>
    </header>

    <!-- Sticky category chip bar. Snaps under the search bar (top:0, z-40)
         at top-[60px], z-30 so the search bar still sits above on top. -->
    <nav
      class="sticky top-[60px] z-30 bg-white border-y border-line/50"
      aria-label="Explore categories"
    >
      <div class="flex gap-2 px-5 py-2.5 overflow-x-auto no-scrollbar">
        <button
          v-for="c in CHIPS"
          :key="c.key"
          type="button"
          :class="[
            'shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors',
            activeKey === c.key
              ? 'bg-navy-1 border-navy-1 text-white'
              : 'bg-white border-line text-ink-2 hover:border-gold hover:bg-gold-light/40',
          ]"
          @click="activeKey = c.key"
        >
          {{ c.label }}
        </button>
      </div>
    </nav>

    <!-- Product grid -->
    <div class="px-5 py-4 grid grid-cols-2 gap-3">
      <article
        v-for="p in items"
        :key="p.id"
        class="rounded-card overflow-hidden bg-white border border-line/50 cursor-pointer transition-all hover:border-gold hover:-translate-y-0.5"
        @click="open(p)"
      >
        <div class="aspect-square relative bg-warm overflow-hidden">
          <img
            :src="marketImageFor(p)"
            :alt="p.name"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <span
            v-if="p.kind === 'fabric'"
            class="absolute top-2 left-2 text-[9px] font-extrabold tracking-wider uppercase bg-navy-1/80 backdrop-blur text-white px-2 py-0.5 rounded-md"
          >
            FABRIC
          </span>
        </div>
        <div class="px-2.5 py-2">
          <div class="text-[12px] text-ink-1 leading-snug line-clamp-2 min-h-[2.4em]">
            {{ p.name }}
          </div>
          <div class="text-sm font-bold text-navy-1 mt-1 tabular-nums">
            {{ formatNaira(p.price) }}
          </div>
        </div>
      </article>

      <!-- Loading skeleton tiles: shown on initial fetch and while the next
           page is streaming in via the IntersectionObserver. -->
      <template v-if="loadingMore">
        <article
          v-for="i in 4"
          :key="`exs-${i}`"
          class="rounded-card overflow-hidden bg-white border border-line/50"
        >
          <AppSkeleton w="w-full" h="aspect-square" rounded="sm" />
          <div class="px-2.5 py-2">
            <AppSkeleton w="w-full" h="h-3" />
            <AppSkeleton w="w-1/3" h="h-3" class="mt-1.5" />
          </div>
        </article>
      </template>
    </div>

    <!-- Sentinel for IntersectionObserver. Sits below the grid; entering the
         viewport (or within 400px) triggers the next page load. -->
    <div ref="sentinel" class="h-1" aria-hidden="true" />

    <!-- Terminal states -->
    <div
      v-if="!loadingInitial && !items.length"
      class="text-center text-[12px] text-ink-3 px-5 py-10"
    >
      Nothing here yet in {{ activeChip.label.toLowerCase() }}.
    </div>
    <div
      v-else-if="!hasMore && items.length"
      class="text-center text-[10px] text-ink-3 tracking-wider uppercase font-bold py-6"
    >
      End of {{ activeChip.label }}
    </div>
  </section>
</template>
