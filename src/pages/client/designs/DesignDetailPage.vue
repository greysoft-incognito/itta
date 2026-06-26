<script setup lang="ts">
// Design product page, proper e-commerce layout (carousel up · details below) with
// rating, sold count, variants, reviews, and related designs.
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useWatcher } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import TopBar from '@/components/layout/TopBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import ProductCarousel from '@/components/product/ProductCarousel.vue';
import VariantPicker from '@/components/product/VariantPicker.vue';
import ProductReviewsSection from '@/components/product/ProductReviewsSection.vue';
import ShareDropdown from '@/components/product/ShareDropdown.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconHeart from '@/components/icons/IconHeart.vue';
import IconHeartFilled from '@/components/icons/IconHeartFilled.vue';
import RelatedProductsRail, {
  type RelatedItem,
} from '@/components/product/RelatedProductsRail.vue';
import { designsApi } from '@/services/api/designs';
import { tailorsApi } from '@/services/api/tailors';
import { productReviewsApi } from '@/services/api/product-reviews';
import { useWishlistStore } from '@/stores/wishlist';
import { useUiStore } from '@/stores/ui';
import { useRecentDesignsStore } from '@/stores/recent-designs';
import { formatNaira } from '@/utils/format';
import { copyToClipboard } from '@/utils/clipboard';
import { enkayCreator, findEnkayDesign } from '@/data/enkay-stub';
import { designImageFor } from '@/utils/images';
import { useHeroScrollProgress } from '@/composables/useHeroScrollProgress';
import type { Design, Tailor } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const wishlist = useWishlistStore();
const ui = useUiStore();
const recent = useRecentDesignsStore();

const id = computed(() => route.params.id as string);

// Detail re-fetches whenever the route id changes (the related rail links to
// sibling designs). detail() now throws on 404: on a fresh mount `data` starts
// null so the template's `v-else` not-found branch covers it; `onError` also
// clears any stale design when navigating param-to-param into a missing id.
const {
  data: design,
  loading,
  onError,
  update,
} = useWatcher(() => designsApi.detail(id.value), [id], { immediate: true });
// Local-stub fallback for EnKay's demo catalog — the backend doesn't know
// about him, so a real `designsApi.detail()` call 404s for these ids. When
// that happens, swap in the local stub instead of dumping the user on the
// "not found" page. Drop once EnKay is seeded server-side.
onError(() => {
  const local = findEnkayDesign(id.value);
  update({ data: local ?? undefined });
});

const tailor = ref<Tailor | null>(null);
const selectedVariant = ref<string | null>(null);

// Reviews + related now come from the API, keyed off the route id so they
// refresh on param-to-param navigation (the related rail links to siblings).
// Reviews arrive paginated (`Paginated<Review>`) — unwrap `data`; related is a
// bare `Design[]`.
const { data: reviewsRes } = useWatcher(() => productReviewsApi.list('design', id.value), [id], {
  immediate: true,
});
const reviews = computed(() => reviewsRes.value?.data ?? []);

const { data: relatedDesignsRes } = useWatcher(() => designsApi.related(id.value), [id], {
  immediate: true,
});
const related = computed<RelatedItem[]>(() =>
  (relatedDesignsRes.value ?? []).map((r) => ({
    id: r.id,
    title: r.title,
    price: r.price,
    swatch: r.swatch,
    imageUrl: r.imageUrl,
    images: r.images,
    rating: r.rating,
    kind: 'design',
  })),
);

// Dependent data derived from the loaded design: variant default + tailor
// fetch. Re-runs each time a new design resolves.
watch(
  design,
  async (d) => {
    if (!d) {
      tailor.value = null;
      selectedVariant.value = null;
      return;
    }
    selectedVariant.value = d.variants?.length ? d.variants[0].id : null;

    // Record the view in the local "Recently viewed" history so the home
    // rail can surface it on the next visit. Deduped + capped in the store.
    recent.recordView({
      id: d.id,
      title: d.title,
      price: d.price,
      imageUrl: d.imageUrl,
      swatch: d.swatch,
    });
    // Resolve the tailor by the design's owner handle. EnKay is a local
    // stub so the API can't resolve him — substitute the local Tailor
    // record. Otherwise best-effort: chip is v-if-gated.
    if (d.creatorId === enkayCreator.id) {
      tailor.value = enkayCreator;
    } else {
      try {
        tailor.value = d.creatorUsername
          ? await tailorsApi.detailByHandle(d.creatorUsername)
          : null;
      } catch {
        tailor.value = null;
      }
    }
  },
  { immediate: true },
);

const bookmarked = computed(() => (design.value ? wishlist.hasDesign(design.value.id) : false));
const isPremium = computed(() => !!design.value?.isPremium);

// Sticky header fades transparent → white as carousel scrolls past.
const heroEl = ref<HTMLElement | null>(null);
const { progress, dark } = useHeroScrollProgress(heroEl);
const headerStyle = computed(() => ({
  backgroundColor: `rgba(255, 255, 255, ${progress.value})`,
  backdropFilter: progress.value > 0.6 ? 'blur(10px)' : 'none',
  WebkitBackdropFilter: progress.value > 0.6 ? 'blur(10px)' : 'none',
  paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
  boxShadow: progress.value > 0.9 ? '0 1px 0 rgba(13,27,42,0.06)' : 'none',
}));

const images = computed(() => {
  const d = design.value;
  if (!d) return [];
  if (d.images?.length) return d.images;
  return [designImageFor(d)];
});

function toggleBookmark() {
  if (!design.value) return;
  const wasSaved = wishlist.hasDesign(design.value.id);
  wishlist.toggleDesign(design.value.id);
  ui.toast(wasSaved ? 'Removed from wishlist' : 'Saved to wishlist', 'success');
}
async function copyId() {
  if (!design.value) return;
  const ok = await copyToClipboard(design.value.fashionId);
  ui.toast(
    ok ? 'Fashion ID copied' : "Couldn't copy. Long-press the ID to copy manually.",
    ok ? 'success' : 'info',
  );
}
function requestThis() {
  if (!design.value) return;
  void router.push({
    path: '/client/sew-request',
    // `tailor` is the tailor's handle (the flow resolves it); pre-select this design.
    query: { tailor: design.value.creatorUsername, design: design.value.id },
  });
}
function viewCreator() {
  const c = tailor.value;
  if (!c) return;
  void router.push(c.username ? `/tailors/@${c.username}` : `/tailors/${c.id}`);
}
</script>

<template>
  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="design">
    <!-- Sticky header, back left, search + share right. Fades to solid white. -->
    <header
      class="sticky top-0 inset-x-0 z-30 px-5 pb-2 flex items-center justify-between gap-2 transition-colors duration-150"
      :class="dark ? 'text-navy-1' : 'text-white'"
      :style="headerStyle"
    >
      <BackButton :tone="dark ? 'light' : 'chip'" fallback="/client" />
      <div class="flex items-center gap-2">
        <RouterLink
          to="/search"
          :class="[
            'w-9 h-9 rounded-full grid place-items-center transition-colors',
            dark
              ? 'bg-warm hover:bg-gold-light text-navy-1'
              : 'bg-white/85 backdrop-blur-md shadow-card hover:bg-white text-navy-1',
          ]"
          aria-label="Search"
        >
          <IconSearch :size="16" />
        </RouterLink>
        <ShareDropdown :fashion-id="design.fashionId" :button-tone="dark ? 'plain' : 'chip'" />
      </div>
    </header>

    <!-- Image carousel, extends UP behind the sticky header. Wishlist heart
         sits in the carousel's bottom-right via the #bottomRight slot. -->
    <div
      ref="heroEl"
      :style="{
        marginTop: 'calc(-1 * (max(0.75rem, env(safe-area-inset-top)) + 3rem))',
      }"
    >
      <ProductCarousel :images="images" :swatch="design.swatch" :alt="design.title" ratio="square">
        <template #bottomRight>
          <button
            type="button"
            class="w-10 h-10 rounded-full bg-white/40 backdrop-blur-md grid place-items-center hover:bg-white/60 transition-colors"
            :aria-label="bookmarked ? 'Remove from wishlist' : 'Save to wishlist'"
            @click="toggleBookmark"
          >
            <IconHeartFilled v-if="bookmarked" :size="18" class="text-coral" />
            <IconHeart v-else :size="18" class="text-navy-1" />
          </button>
        </template>
      </ProductCarousel>
    </div>

    <!-- Title first, then quiet meta (Fashion ID + sold), then price. -->
    <section class="px-5 pt-5 pb-4 bg-white">
      <span
        v-if="design.isPremium"
        class="inline-flex items-center gap-1 text-[9px] font-bold tracking-wider bg-gold/15 text-gold-dark px-2 py-0.5 rounded-md mb-2"
      >
        <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-gold-dark fill-none" stroke-width="2">
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0110 0v4" />
        </svg>
        PLUS PREMIUM
      </span>
      <h2 class="text-[15px] font-medium text-ink-1 leading-snug">
        {{ design.title }}
      </h2>
      <div class="mt-1.5 text-[11px] text-ink-3 flex items-center gap-1.5">
        <button
          type="button"
          class="inline-flex items-center gap-1 font-bold text-navy-4 hover:text-navy-1 tabular-nums"
          @click="copyId"
        >
          {{ design.fashionId }}
          <IconCopy :size="11" class="text-navy-4" />
        </button>
        <span v-if="design.soldCount" class="text-ink-3">
          · <span class="font-bold text-ink-1">{{ design.soldCount }}</span> sold
        </span>
      </div>
      <div class="mt-3 flex items-baseline gap-1.5">
        <span class="text-xl font-bold text-navy-1 tabular-nums">
          {{ isPremium ? ', , ' : formatNaira(design.price) }}
        </span>
        <span class="text-[11px] text-ink-3">starting price</span>
      </div>
    </section>

    <!-- Variants -->
    <section v-if="design.variants?.length" class="px-5 py-3 border-t border-line bg-white">
      <VariantPicker v-model="selectedVariant" :variants="design.variants" label="Color" />
    </section>

    <!-- Tailor card -->
    <section v-if="tailor" class="px-5 py-4 border-t border-line bg-white">
      <button type="button" class="flex items-center gap-3 w-full text-left" @click="viewCreator">
        <AppAvatar :src="tailor.avatarUrl" :name="tailor.name" size="md" tone="navy" />
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-bold text-ink-1 truncate">{{ tailor.name }}</span>
            <span
              v-if="tailor.proSubscriber"
              class="text-[8px] font-bold bg-gold text-navy-1 px-1.5 py-0.5 rounded-md tracking-wider"
              >PRO</span
            >
          </div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            ★ {{ tailor.rating.toFixed(1) }} ({{ tailor.reviewCount }}) ·
            {{ tailor.location }}
          </div>
        </div>
        <span class="text-lg text-ink-3">›</span>
      </button>
    </section>

    <!-- About -->
    <section class="px-5 py-5 border-t border-line bg-white">
      <h3 class="text-xs font-bold text-ink-3 tracking-wider mb-2">ABOUT THIS DESIGN</h3>
      <p class="text-sm text-ink-2 leading-relaxed">
        Curated piece from <strong class="text-ink-1">{{ tailor?.name }}</strong
        >. The design is fully bespoke, you'll be measured, fabric selected, and the cut adjusted to
        your body. Use this as a starting point or send the Fashion ID directly to any tailor.
      </p>
    </section>

    <!-- Reviews -->
    <ProductReviewsSection
      :reviews="reviews"
      :average-rating="design.rating"
      :review-count="design.reviewCount"
    />

    <!-- Related designs -->
    <RelatedProductsRail :items="related" title="More from this tailor" />

    <BottomActionBar
      v-if="!isPremium"
      label="Request this design"
      variant="primary"
      @click="requestThis"
    />
    <BottomActionBar v-else label="Unlock with Itta Plus" variant="gold" />
  </template>

  <!-- 404 fallback. The most common reason a design id 404s is that it's an
       Itta Plus premium design the viewer doesn't have access to (the
       backend gates /designs/:id by subscription rather than returning a
       locked-but-visible record). Surface a friendly upsell instead of a
       dead-end "Design not found", and keep an escape hatch back to the
       home feed. -->
  <template v-else>
    <TopBar title="Design" back-fallback="/client" />
    <section class="min-h-[55vh] flex flex-col items-center justify-center text-center px-8 py-10">
      <span class="w-16 h-16 rounded-full bg-gold-light grid place-items-center mb-5">
        <svg viewBox="0 0 24 24" class="w-8 h-8 fill-gold-dark" aria-hidden="true">
          <polygon points="12 2 15 9 22 10 17 15 18 22 12 19 6 22 7 15 2 10 9 9 12 2" />
        </svg>
      </span>
      <h1 class="font-display text-xl font-bold text-ink-1">Premium design</h1>
      <p class="text-sm text-ink-3 mt-2 max-w-xs leading-relaxed">
        This design lives behind Itta Plus. Subscribe to unlock the gallery
        and place a sew request with the tailor.
      </p>
      <div class="mt-6 grid gap-2 w-full max-w-xs">
        <RouterLink
          to="/settings/subscription"
          class="bg-gold text-navy-1 text-sm font-bold py-2.5 rounded-btn hover:bg-gold/90 transition-colors"
        >
          Try Itta Plus
        </RouterLink>
        <RouterLink to="/client" class="text-[11px] text-ink-3 font-bold py-2 hover:text-navy-1">
          Back to home
        </RouterLink>
      </div>
    </section>
  </template>
</template>
