<script setup lang="ts">
// Marketplace feed used by the Client home page. Either as the "More to
// love" tail under the Explore tab (no `kind` prop → mixed feed), or as
// the entire body when one of the other top-level tabs is active (Ready-
// made / Fabrics / Accessories) — the page passes `kind` and the feed
// filters accordingly. Owns its own paging + infinite scroll; the tab
// chips themselves live on the page so they can sit sticky under the
// search bar.
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { marketApi } from '@/services/api/market';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import ProductCard from '@/components/domain/ProductCard.vue';
import { splitByParity } from '@/utils/feed-layout';
import type { MarketKind, MarketProduct } from '@/types/domain';

interface Props {
  /** Optional kind filter (ready-made / fabric / accessory). */
  kind?: MarketKind;
  /** Optional sub-category filter (free-text, e.g. "Agbada"). */
  category?: string;
  /** Optional heading shown above the grid (e.g. "More to love"). */
  title?: string;
}
const props = defineProps<Props>();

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
      kind: props.kind,
      category: props.category,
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

// Reset paging when the parent flips either filter (tab change on the page).
watch([() => props.kind, () => props.category], () => resetAndLoad());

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

const columns = computed(() => splitByParity(items.value));

const kindLabel = computed(() => {
  if (!props.kind) return 'feed';
  if (props.kind === 'ready-made') return "ready-mades";
  if (props.kind === 'fabric') return 'fabrics';
  if (props.kind === 'accessory') return 'accessories';
  return 'feed';
});
</script>

<template>
  <!-- The whole feed — optional heading + product grid + terminal states —
       is ONE white section sitting on the grey body. Heading and cards
       share the same white container so they read as a unit; grey only
       shows in the gutter ABOVE/BELOW this section, never between the
       heading and its cards or between two cards inside it. -->
  <section class="page-section">
    <h2
      v-if="title"
      class="px-5 py-3 text-[13px] font-medium text-ink-3 text-center tracking-wide"
    >
      {{ title }}
    </h2>

    <!-- Product grid — two flex columns with parity-based distribution.
         Even-indexed items render in the left column, odd in the right.
         This is the masonry-without-reflow trick: paginated appends only
         add to the tail of one column, so existing cards never shift.
         Spacing helpers (.feed-surface + .feed-item) still apply. -->
    <div class="feed-surface pb-5 flex items-start">
      <div class="flex-1 min-w-0">
        <ProductCard v-for="p in columns.left" :key="p.id" :product="p" />
        <template v-if="loadingMore">
          <article v-for="i in 2" :key="`lsk-${i}`" class="feed-item">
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
        <template v-if="loadingMore">
          <article v-for="i in 2" :key="`rsk-${i}`" class="feed-item">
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

    <!-- Sentinel for IntersectionObserver — entering the viewport (or coming
         within 400px) triggers the next page. -->
    <div ref="sentinel" class="h-1" aria-hidden="true" />

    <!-- Terminal states. Light typography only, no boxes. -->
    <div
      v-if="!loadingInitial && !items.length"
      class="text-center text-[12px] text-ink-3 px-5 py-10"
    >
      Nothing here yet in {{ kindLabel }}.
    </div>
    <div
      v-else-if="!hasMore && items.length"
      class="text-center text-[11px] text-ink-3 py-6"
    >
      You've reached the end
    </div>
  </section>
</template>
