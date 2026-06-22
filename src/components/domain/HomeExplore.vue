<script setup lang="ts">
// Marketplace feed used by the Client home page. Either as the "More to
// love" tail under the Explore tab (no `kind` prop → mixed feed), or as
// the entire body when one of the other top-level tabs is active (Ready-
// made / Fabrics / Accessories) — the page passes `kind` and the feed
// filters accordingly. Owns its own paging + infinite scroll; the tab
// chips themselves live on the page so they can sit sticky under the
// search bar.
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { marketApi } from '@/services/api/market';
import { marketImageFor } from '@/utils/images';
import { formatNaira } from '@/utils/format';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import type { MarketKind, MarketProduct } from '@/types/domain';

// Deterministic FNV-1a hash on the product id. Used to scatter the
// discount + urgency badges across the grid without the same product
// flipping its label between visits.
function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function discountFor(id: string): number | null {
  const h = hashId(id);
  // ~30% of products show a discount, banded at 10/15/20/25/30/40%.
  if (h % 100 >= 30) return null;
  const tiers = [10, 15, 20, 25, 30, 40];
  return tiers[h % tiers.length]!;
}
function urgencyFor(id: string): string | null {
  const h = hashId(id);
  const bucket = (h >> 8) % 100;
  if (bucket >= 95) return '🔥 Selling fast';
  if (bucket >= 88) return 'Trending';
  if (bucket >= 82) return 'Low stock';
  return null;
}

interface Props {
  /** Optional kind filter (ready-made / fabric / accessory). */
  kind?: MarketKind;
  /** Optional sub-category filter (free-text, e.g. "Agbada"). */
  category?: string;
  /** Optional heading shown above the grid (e.g. "More to love"). */
  title?: string;
}
const props = defineProps<Props>();

const router = useRouter();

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

function open(p: MarketProduct) {
  void router.push(`/marketplace/${p.id}`);
}

const kindLabel = computed(() => {
  if (!props.kind) return 'feed';
  if (props.kind === 'ready-made') return "ready-mades";
  if (props.kind === 'fabric') return 'fabrics';
  if (props.kind === 'accessory') return 'accessories';
  return 'feed';
});
</script>

<template>
  <section>
    <!-- Optional section heading. Used by the page when this feed serves as
         "More to love" under the Explore tab. Centred, medium weight so it
         reads as a soft divider, not another rail title. -->
    <h2
      v-if="title"
      class="px-5 pt-3 pb-3 text-[13px] font-medium text-ink-3 text-center tracking-wide"
    >
      {{ title }}
    </h2>

    <!-- Product grid — CSS columns instead of grid, so each card sizes to
         its own content (image + name lines + optional urgency cue) and the
         shorter card next to a taller one isn't padded out to match its
         height. break-inside-avoid keeps every card whole in one column. -->
    <div class="px-5 pt-1 pb-5 columns-2 gap-x-3">
      <article
        v-for="p in items"
        :key="p.id"
        class="cursor-pointer break-inside-avoid mb-4"
        @click="open(p)"
      >
        <div class="aspect-square rounded-[10px] bg-warm overflow-hidden relative">
          <img
            :src="marketImageFor(p)"
            :alt="p.name"
            loading="lazy"
            class="w-full h-full object-cover"
          />
          <!-- Discount badge — only on the ~30% of products with a tier. -->
          <span
            v-if="discountFor(p.id)"
            class="absolute top-1.5 left-1.5 bg-coral text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-md tracking-tight"
          >
            -{{ discountFor(p.id) }}%
          </span>
        </div>
        <div class="px-0.5 pt-2">
          <div class="text-[13px] text-ink-1 leading-snug line-clamp-2">
            {{ p.name }}
          </div>
          <div class="flex items-baseline gap-1.5 mt-1">
            <span class="text-sm font-bold text-navy-1 tabular-nums">
              {{ formatNaira(discountFor(p.id) ? p.price * (1 - discountFor(p.id)! / 100) : p.price) }}
            </span>
            <span
              v-if="discountFor(p.id)"
              class="text-[10px] text-ink-3 line-through tabular-nums"
            >
              {{ formatNaira(p.price) }}
            </span>
          </div>
          <!-- Urgency cue. Rare (~18% of products) — picks one of three
               messages from the deterministic hash so it doesn't flicker
               on re-render. -->
          <div
            v-if="urgencyFor(p.id)"
            class="mt-1 inline-flex items-center text-[10px] font-bold text-coral"
          >
            {{ urgencyFor(p.id) }}
          </div>
        </div>
      </article>

      <!-- Loading skeleton tiles. Same masonry-friendly wrapper as real
           cards so the column flow doesn't jump when content lands. -->
      <template v-if="loadingMore">
        <article v-for="i in 4" :key="`exs-${i}`" class="break-inside-avoid mb-4">
          <AppSkeleton w="w-full" h="aspect-square" rounded="md" />
          <div class="px-0.5 pt-2">
            <AppSkeleton w="w-full" h="h-3" />
            <AppSkeleton w="w-1/3" h="h-3" class="mt-1.5" />
          </div>
        </article>
      </template>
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
