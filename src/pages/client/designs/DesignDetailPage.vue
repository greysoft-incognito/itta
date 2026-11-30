<script setup lang="ts">
// Design product page, proper e-commerce layout (carousel up · details below) with
// rating, sold count, variants, reviews, and related designs.
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useWatcher } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import DesignDetailSkeleton from '@/components/skeletons/DesignDetailSkeleton.vue';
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
import { designImageFor } from '@/utils/images';
import { seasonLabel } from '@/utils/diaspora';
import { useHeroScrollProgress } from '@/composables/useHeroScrollProgress';
import type { Tailor } from '@/types/domain';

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
const { data: design, loading } = useWatcher(() => designsApi.detail(id.value), [id], {
  immediate: true,
});

const tailor = ref<Tailor | null>(null);
const selectedVariant = ref<string | null>(null);

// Reviews + related now come from the API, keyed off the route id so they
// refresh on param-to-param navigation (the related rail links to siblings).
// Reviews arrive paginated (`Paginated<Review>`), unwrap `data`; related is a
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
    // Resolve the tailor by the design's owner handle. Best-effort: the chip
    // is v-if-gated, so a miss just hides it.
    {
      try {
        tailor.value = d.tailorUsername ? await tailorsApi.detailByHandle(d.tailorUsername) : null;
      } catch {
        tailor.value = null;
      }
    }
  },
  { immediate: true },
);

const bookmarked = computed(() => (design.value ? wishlist.hasDesign(design.value.id) : false));
/** A premium design this viewer has not unlocked (set by the server). */
const locked = computed(() => !!design.value?.locked);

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
    // A Diaspora-market design also flags the request for delivery abroad.
    query: {
      tailor: design.value.tailorUsername,
      design: design.value.id,
      ...(design.value.diaspora ? { diaspora: '1' } : {}),
    },
  });
}
function viewTailor() {
  const c = tailor.value;
  if (!c) return;
  void router.push(c.username ? `/tailors/@${c.username}` : `/tailors/${c.id}`);
}
</script>

<template>
  <DesignDetailSkeleton v-if="loading" />

  <template v-else-if="design">
    <!-- Sticky header, back left, search + share right. Fades to solid white. -->
    <header
      class="sticky top-0 inset-x-0 z-30 px-5 pb-2 flex items-center justify-between gap-2 transition-colors duration-150"
      :class="dark ? 'text-cui-ink' : 'text-white'"
      :style="headerStyle"
    >
      <BackButton :tone="dark ? 'light' : 'chip'" fallback="/client" />
      <div class="flex items-center gap-2">
        <RouterLink
          to="/search"
          :class="[
            'w-9 h-9 rounded-full grid place-items-center transition-colors',
            dark
              ? 'bg-cui-panel hover:bg-cui-line/60 text-cui-ink'
              : 'bg-white/85 backdrop-blur-md shadow-card hover:bg-white text-cui-ink',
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
            <IconHeartFilled v-if="bookmarked" :size="18" class="text-cui-accent" />
            <IconHeart v-else :size="18" class="text-cui-ink" />
          </button>
        </template>
      </ProductCarousel>
    </div>

    <!-- Title first, then quiet meta (Fashion ID + sold), then price. -->
    <section class="px-5 pt-5 pb-4 bg-white">
      <span
        v-if="design.isPremium"
        class="inline-flex items-center gap-1 text-[10px] leading-4 font-medium tracking-wide bg-cui-accent/10 text-cui-accent-deep px-2 py-0.5 rounded-md mb-2"
      >
        <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-cui-accent-deep fill-none" stroke-width="2">
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0110 0v4" />
        </svg>
        PREMIUM
      </span>
      <h2 class="text-[15px] font-medium text-cui-ink leading-snug">
        {{ design.title }}
      </h2>
      <div class="mt-1.5 text-xs text-cui-mute flex items-center gap-1.5">
        <button
          type="button"
          class="inline-flex items-center gap-1 font-semibold text-cui-accent hover:text-cui-accent-deep tabular-nums"
          @click="copyId"
        >
          {{ design.fashionId }}
          <IconCopy :size="11" class="text-cui-accent" />
        </button>
        <span v-if="design.soldCount" class="text-cui-mute">
          · <span class="font-bold text-cui-ink">{{ design.soldCount }}</span> sold
        </span>
      </div>
      <div class="mt-3 flex items-baseline gap-1.5">
        <template v-if="locked">
          <span class="text-sm font-semibold text-cui-ink">Price shown to Premium members</span>
        </template>
        <template v-else>
          <span class="text-xl font-bold text-cui-ink tabular-nums">
            {{ formatNaira(design.price) }}
          </span>
          <span class="text-xs text-cui-mute">starting price</span>
        </template>
      </div>
      <!-- Diaspora-market design: say it ships abroad and which season it suits. -->
      <RouterLink
        v-if="design.diaspora"
        to="/diaspora"
        class="mt-3 flex items-center gap-2.5 bg-cui-panel rounded-btn px-3 py-2.5"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-cui-accent fill-none shrink-0"
          stroke-width="1.8"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
        </svg>
        <span class="flex-1 min-w-0 text-xs text-cui-body leading-snug">
          <strong class="text-cui-ink">Ships abroad</strong> ·
          {{ seasonLabel(design.season) }} design. Shipping is added to the tailor's quote.
        </span>
      </RouterLink>
    </section>

    <!-- Variants -->
    <section v-if="design.variants?.length" class="px-5 py-3 border-t border-cui-line bg-white">
      <VariantPicker v-model="selectedVariant" :variants="design.variants" label="Colour" />
    </section>

    <!-- Tailor card -->
    <section v-if="tailor" class="px-5 py-4 border-t border-cui-line bg-white">
      <button type="button" class="flex items-center gap-3 w-full text-left" @click="viewTailor">
        <AppAvatar :src="tailor.avatarUrl" :name="tailor.name" size="md" tone="navy" />
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-bold text-cui-ink truncate">{{ tailor.name }}</span>
            <span
              v-if="tailor.proSubscriber"
              class="text-xs font-medium bg-cui-accent/10 text-cui-accent-deep px-1.5 py-0.5 rounded-md tracking-wide uppercase"
              >{{ tailor.plan?.name ?? 'Pro' }}</span
            >
          </div>
          <div class="text-xs text-cui-mute mt-0.5">
            ★ {{ tailor.rating.toFixed(1) }} ({{ tailor.reviewCount }}) ·
            {{ tailor.location }}
          </div>
        </div>
        <span class="text-lg text-cui-mute">›</span>
      </button>
    </section>

    <!-- About -->
    <section class="px-5 py-5 border-t border-cui-line bg-white">
      <h3 class="text-xs font-medium text-cui-mute tracking-wide mb-2">ABOUT THIS DESIGN</h3>
      <p class="text-sm text-cui-body leading-relaxed">
        Curated piece from
        <strong class="text-cui-ink">{{ tailor?.name || design.providerName }}</strong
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
      v-if="!locked"
      label="Request this design"
      variant="primary"
      @click="requestThis"
    />
    <BottomActionBar
      v-else
      label="Unlock with Premium"
      variant="gold"
      @click="router.push('/settings/subscription')"
    />
  </template>

  <!-- 404 fallback. The most common reason a design id 404s is that it's an
       Premium-only design the viewer doesn't have access to (the
       backend gates /designs/:id by subscription rather than returning a
       locked-but-visible record). Surface a friendly upsell instead of a
       dead-end "Design not found", and keep an escape hatch back to the
       home feed. -->
  <template v-else>
    <TopBar title="Design" back-fallback="/client" />
    <section class="min-h-[55vh] flex flex-col items-center justify-center text-center px-8 py-10">
      <span class="w-16 h-16 rounded-full bg-cui-accent/10 grid place-items-center mb-5">
        <svg viewBox="0 0 24 24" class="w-8 h-8 fill-cui-accent" aria-hidden="true">
          <polygon points="12 2 15 9 22 10 17 15 18 22 12 19 6 22 7 15 2 10 9 9 12 2" />
        </svg>
      </span>
      <h1 class="font-display text-xl font-bold text-cui-ink">Premium design</h1>
      <p class="text-sm text-cui-mute mt-2 max-w-xs leading-relaxed">
        This design is for Premium members. Subscribe to unlock the gallery and place a sew request
        with the tailor.
      </p>
      <div class="mt-6 grid gap-2 w-full max-w-xs">
        <RouterLink
          to="/settings/subscription"
          class="bg-cui-accent text-white text-sm font-bold py-2.5 rounded-btn hover:bg-cui-accent-deep transition-colors"
        >
          Try Premium
        </RouterLink>
        <RouterLink
          to="/client"
          class="text-xs text-cui-mute font-semibold py-2 hover:text-cui-ink"
        >
          Back to home
        </RouterLink>
      </div>
    </section>
  </template>
</template>
