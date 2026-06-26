<script setup lang="ts">
// Curated-collection landing page (`/c/:slug`). One dynamic page for every
// spotlight banner, flash sale, and editorial edit — same shape used by
// Shopify (`/collections/:handle`), ASOS Edits, Amazon Storefronts. Tap
// any featured surface on the home page and you land HERE with that
// curation visible, instead of being dumped on the generic marketplace.
//
// Anatomy: TopBar · full-bleed hero · curated items grid · related
// collections rail · "More to love" tail. Flash-sale-shaped collections
// (collection.expiresAt is set) get a countdown caption + bottom CTA.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useWatcher } from '@/services/alova';
import { collectionsApi } from '@/services/api/collections';
import { designsApi } from '@/services/api/designs';
import { marketApi } from '@/services/api/market';
import { findCollection, mockCollections } from '@/data/collections-mock';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import RelatedProductsRail, {
  type RelatedItem,
} from '@/components/product/RelatedProductsRail.vue';
import { formatNaira } from '@/utils/format';
import type { Collection, CollectionFeed, CollectionItemRef } from '@/types/collection';
import type { Design, MarketProduct } from '@/types/domain';

const route = useRoute();
const router = useRouter();

const slug = computed(() => route.params.slug as string);

// Same soft-landing pattern as `DesignDetailPage` + `findEnkayDesign`: the
// backend route is missing (BACKEND_TODO §8.k), so a 404 means "fall back
// to the local fixture", not "the slug doesn't exist". When the endpoint
// ships and the fallback returns undefined too, we render the not-found
// branch.
const {
  data: collection,
  loading,
  onError,
  update,
} = useWatcher(() => collectionsApi.detail(slug.value), [slug], { immediate: true });

onError(() => {
  const local = findCollection(slug.value);
  update({ data: local ?? undefined });
});

// "Tag tone" colour for the hero chip. Mirrors HomeHeroCarousel.
const tagToneClass = (tone: Collection['tagTone']) =>
  tone === 'coral'
    ? 'bg-coral/90 text-white'
    : tone === 'teal'
      ? 'bg-teal/90 text-white'
      : 'bg-gold/90 text-navy-1';

// Live countdown caption when collection.expiresAt is set. Re-ticks every
// second; "Ends in 12h 34m" until under an hour, then "Ends in 34m 12s".
const now = ref(Date.now());
let tickTimer = 0;
onMounted(() => {
  tickTimer = window.setInterval(() => {
    now.value = Date.now();
  }, 1000);
});
onBeforeUnmount(() => {
  if (tickTimer) window.clearInterval(tickTimer);
});

const countdown = computed<string | null>(() => {
  const expires = collection.value?.expiresAt;
  if (!expires) return null;
  const ms = new Date(expires).getTime() - now.value;
  if (ms <= 0) return 'Ended';
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (hours > 0) return `Ends in ${hours}h ${minutes}m`;
  return `Ends in ${minutes}m ${seconds}s`;
});

const isFlashSale = computed(() => !!collection.value?.expiresAt);

// ─── Feed-mode collections ─────────────────────────────────────────────
// When `collection.feed` is set the page swaps its static items for a
// live fetch against the matching endpoint (trending, picked-for-you,
// fresh-fabrics). Lets the same `/c/:slug` surface serve the homepage
// "See all" links that used to dump users on the marketplace.
const dynamicItems = ref<CollectionItemRef[]>([]);
const loadingDynamic = ref(false);

function designToRef(d: Design): CollectionItemRef {
  return {
    kind: 'design',
    id: d.id,
    preview: {
      title: d.title,
      price: d.price,
      imageUrl: d.imageUrl,
      swatch: d.swatch,
      rating: d.rating,
    },
  };
}

function fabricToRef(p: MarketProduct): CollectionItemRef {
  return {
    kind: 'fabric',
    id: p.id,
    preview: {
      title: p.name,
      price: p.price,
      imageUrl: p.imageUrl,
      swatch: p.swatch ?? 'linear-gradient(135deg,#f5f5f7,#e0e0e8)',
      rating: p.rating,
    },
  };
}

async function loadFeed(feed: CollectionFeed) {
  loadingDynamic.value = true;
  try {
    if (feed === 'trending-designs') {
      const designs = await designsApi.trending();
      dynamicItems.value = designs.map(designToRef);
    } else if (feed === 'picked-for-you') {
      // BACKEND_TODO §8.b — no /me/picks endpoint yet. Mirror the
      // HomePage's stub (trending reversed) until it lands.
      const designs = await designsApi.trending();
      dynamicItems.value = [...designs].reverse().map(designToRef);
    } else if (feed === 'fresh-fabrics') {
      const res = await marketApi.list({ kind: 'fabric', perPage: 24 });
      dynamicItems.value = (res.data ?? []).map(fabricToRef);
    }
  } catch {
    dynamicItems.value = [];
  } finally {
    loadingDynamic.value = false;
  }
}

watch(
  () => collection.value?.feed,
  (feed) => {
    if (feed) {
      void loadFeed(feed);
    } else {
      dynamicItems.value = [];
    }
  },
  { immediate: true },
);

// Items the grid actually renders. Feed-mode collections show
// `dynamicItems`; everything else uses the static curation.
const displayItems = computed<CollectionItemRef[]>(() =>
  collection.value?.feed ? dynamicItems.value : (collection.value?.items ?? []),
);

// Open an item in the curated grid → its own detail route.
function openItem(item: CollectionItemRef) {
  const path =
    item.kind === 'design'
      ? `/designs/${item.id}`
      : item.kind === 'rental'
        ? `/rentals/${item.id}`
        : `/marketplace/${item.id}`;
  void router.push(path);
}

// Hydrated related-collection chips (those whose slugs resolve in our local
// fixture). Backend would return inline previews here — until then we
// resolve sibling slugs against `mockCollections`.
const relatedCollections = computed(() => {
  const slugs = collection.value?.relatedSlugs ?? [];
  return slugs
    .map((s) => mockCollections.find((c) => c.slug === s))
    .filter((c): c is Collection => Boolean(c));
});

// "More to love" tail — generic marketplace items, kind-agnostic. Same
// primitive used on the design / market detail pages.
const { data: moreRes, loading: loadingMore } = useWatcher(
  () => marketApi.list({ page: 1, perPage: 8 }),
  [slug],
  { immediate: true },
);
const moreToLove = computed<RelatedItem[]>(() =>
  (moreRes.value?.data ?? []).map((p) => ({
    id: p.id,
    title: p.name,
    price: p.price,
    swatch: p.swatch ?? 'linear-gradient(135deg,#f5f5f7,#e0e0e8)',
    imageUrl: p.imageUrl,
    images: p.images,
    rating: p.rating,
    kind: 'market',
  })),
);

// Bottom CTA for flash-sale-shaped collections — wraps the curated items
// in a single sticky action. Spotlights don't carry a bottom action (taps
// happen through the individual item cards).
function shopTheSale() {
  // Scroll the grid into view — same page, no navigation. The items are
  // already visible; this is a soft nudge for very long pages.
  document.getElementById('collection-items')?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  });
}

// On every slug change reset scroll — KeepAlive caches the page so a
// navigation from /c/spotlight-1 → /c/spotlight-2 would otherwise inherit
// the previous scroll position.
watch(slug, () => {
  window.scrollTo({ top: 0 });
});
</script>

<template>
  <DetailPageSkeleton v-if="loading && !collection" />

  <template v-else-if="collection">
    <TopBar :title="collection.tagLabel ?? 'Collection'" tone="dark" back-fallback="/client" />

    <!-- Hero block. Edge-to-edge image (or gradient), bottom-aligned text
         overlay. Mirrors HomeHeroCarousel's no-image fallback layout. -->
    <section
      class="relative w-full aspect-[16/10] overflow-hidden bg-warm"
      :style="!collection.heroImageUrl && collection.heroBg ? { background: collection.heroBg } : undefined"
    >
      <img
        v-if="collection.heroImageUrl"
        :src="collection.heroImageUrl"
        :alt="collection.title"
        class="absolute inset-0 w-full h-full object-cover"
      />
      <!-- Bottom gradient + content -->
      <div
        class="absolute inset-0 flex flex-col justify-end px-5 pb-5 text-white bg-gradient-to-b from-transparent from-[40%] to-navy-1/85"
      >
        <span
          v-if="collection.tagLabel"
          :class="[
            tagToneClass(collection.tagTone),
            'text-[9px] font-bold px-2.5 py-1 rounded-md tracking-wider w-fit mb-2',
          ]"
        >
          {{ collection.tagLabel }}
        </span>
        <h1
          class="font-display text-2xl font-bold leading-tight"
          style="text-shadow: 0 2px 12px rgba(0, 0, 0, 0.3)"
        >
          {{ collection.title }}
        </h1>
        <p v-if="collection.subtitle" class="text-[12px] text-white/85 mt-1">
          {{ collection.subtitle }}
        </p>
        <p
          v-if="countdown"
          class="mt-2 text-[11px] font-semibold text-coral tracking-wide"
        >
          {{ countdown }}
        </p>
      </div>
    </section>

    <!-- Curated items grid. 2 columns; tap → entity's detail page. -->
    <section id="collection-items" class="px-5 pt-5 bg-white">
      <h2 class="text-sm font-bold text-ink-1 mb-3">
        {{ collection.feed ? collection.title : 'In this collection' }}
      </h2>

      <!-- Loading state: feed-mode collections show skeleton cards while
           the live fetch lands. Static collections never hit this state
           (their items are bundled with the collection metadata). -->
      <div v-if="loadingDynamic && !displayItems.length" class="grid grid-cols-2 gap-3">
        <article
          v-for="i in 6"
          :key="`coll-sk-${i}`"
          class="bg-white border border-line rounded-[18px] overflow-hidden"
        >
          <AppSkeleton w="w-full" h="aspect-square" />
          <div class="px-3 py-2.5">
            <AppSkeleton w="w-3/4" h="h-3" />
            <AppSkeleton w="w-1/2" h="h-3" class="mt-1.5" />
          </div>
        </article>
      </div>

      <div v-else-if="displayItems.length === 0" class="text-xs text-ink-3 py-6 text-center">
        Curation refreshing — check back soon.
      </div>

      <div v-else class="grid grid-cols-2 gap-3">
        <article
          v-for="item in displayItems"
          :key="item.id"
          class="bg-white border border-line rounded-[18px] overflow-hidden cursor-pointer transition-all hover:border-gold hover:-translate-y-0.5"
          @click="openItem(item)"
        >
          <div class="relative aspect-square bg-warm overflow-hidden">
            <img
              v-if="item.preview?.imageUrl"
              :src="item.preview.imageUrl"
              :alt="item.preview.title"
              loading="lazy"
              class="absolute inset-0 w-full h-full object-cover"
            />
            <div
              v-if="item.preview?.swatch && !item.preview?.imageUrl"
              class="absolute inset-0"
              :style="{ background: item.preview.swatch }"
            />
          </div>
          <div class="px-3 py-2.5">
            <div class="text-xs font-bold text-ink-1 truncate">
              {{ item.preview?.title ?? 'Untitled' }}
            </div>
            <div v-if="item.preview?.price != null" class="text-xs font-bold text-navy-1 mt-1">
              {{ formatNaira(item.preview.price, { compact: true }) }}
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- Related collections rail. Image-cards linking to sibling slugs. -->
    <section
      v-if="relatedCollections.length"
      class="px-5 pt-6 bg-white"
    >
      <h2 class="text-sm font-bold text-ink-1 mb-3">More collections</h2>
      <div class="flex gap-2.5 overflow-x-auto no-scrollbar -mx-5 px-5 pb-1">
        <RouterLink
          v-for="rel in relatedCollections"
          :key="rel.slug"
          :to="`/c/${rel.slug}`"
          class="shrink-0 w-[160px] rounded-[16px] overflow-hidden border border-line hover:border-gold transition-colors"
        >
          <div class="relative aspect-[3/2] bg-warm">
            <img
              v-if="rel.heroImageUrl"
              :src="rel.heroImageUrl"
              :alt="rel.title"
              loading="lazy"
              class="absolute inset-0 w-full h-full object-cover"
            />
            <div
              v-else
              class="absolute inset-0"
              :style="{ background: rel.heroBg ?? 'linear-gradient(135deg,#0d1b2a,#1a3a5a)' }"
            />
          </div>
          <div class="px-3 py-2">
            <div class="text-xs font-bold text-ink-1 truncate">{{ rel.title }}</div>
            <div v-if="rel.subtitle" class="text-[10px] text-ink-3 truncate mt-0.5">
              {{ rel.subtitle }}
            </div>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- "More to love" tail — generic marketplace pull, same rail used on
         the design / market detail pages. -->
    <RelatedProductsRail
      v-if="!loadingMore && moreToLove.length"
      :items="moreToLove"
      title="More to love"
    />

    <!-- Padding under the last rail so content clears the action bar
         (only present on flash-sale shape; spotlights use the bottom nav). -->
    <div :class="isFlashSale ? 'pb-24' : 'pb-8'" />

    <!-- Flash-sale CTA. Spotlights don't carry one — taps happen on items. -->
    <BottomActionBar
      v-if="isFlashSale"
      label="Shop the sale"
      variant="gold"
      @click="shopTheSale"
    />
  </template>

  <!-- Not-found branch: slug doesn't exist locally and the backend 404'd. -->
  <main v-else class="min-h-screen grid place-items-center bg-white px-6">
    <div class="text-center max-w-xs">
      <div class="text-base font-bold text-ink-1">Collection not found</div>
      <p class="text-xs text-ink-3 mt-2">
        This curation may have ended or the link is mistyped.
      </p>
      <button
        type="button"
        class="mt-5 inline-flex px-5 py-2.5 rounded-full border border-line text-xs font-semibold text-ink-1 hover:border-ink-2"
        @click="router.replace('/client')"
      >
        Back home
      </button>
    </div>
  </main>
</template>
