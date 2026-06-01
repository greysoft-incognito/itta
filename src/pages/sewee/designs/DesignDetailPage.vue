<script setup lang="ts">
// Design product page — proper e-commerce layout (carousel up · details below) with
// rating, sold count, variants, reviews, and related designs.
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import ProductCarousel from '@/components/product/ProductCarousel.vue';
import RatingStars from '@/components/product/RatingStars.vue';
import VariantPicker from '@/components/product/VariantPicker.vue';
import ProductReviewsSection from '@/components/product/ProductReviewsSection.vue';
import RelatedProductsRail, {
  type RelatedItem,
} from '@/components/product/RelatedProductsRail.vue';
import { designsApi } from '@/services/api/designs';
import { fashionersApi } from '@/services/api/fashioners';
import { findProductReviews, relatedDesigns } from '@/data/mock';
import { useWishlistStore } from '@/stores/wishlist';
import { useUiStore } from '@/stores/ui';
import { formatNaira } from '@/utils/format';
import { designImage } from '@/utils/images';
import type { Design, Fashioner, ProductReview } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const wishlist = useWishlistStore();
const ui = useUiStore();

const design = ref<Design | null>(null);
const fashioner = ref<Fashioner | null>(null);
const reviews = ref<ProductReview[]>([]);
const related = ref<RelatedItem[]>([]);
const loading = ref(true);
const selectedVariant = ref<string | null>(null);

const bookmarked = computed(() => (design.value ? wishlist.hasDesign(design.value.id) : false));
const isPremium = computed(() => !!design.value?.isPremium);

const images = computed(() => {
  const d = design.value;
  if (!d) return [];
  if (d.images?.length) return d.images;
  if (d.imageUrl) return [d.imageUrl];
  return [designImage(`design-${d.id}`)];
});

function toggleBookmark() {
  if (!design.value) return;
  const wasSaved = wishlist.hasDesign(design.value.id);
  wishlist.toggleDesign(design.value.id);
  ui.toast(wasSaved ? 'Removed from wishlist' : 'Saved to wishlist', 'success');
}
function copyId() {
  if (!design.value) return;
  void navigator.clipboard?.writeText(design.value.fashionId);
  ui.toast('Fashion ID copied', 'success');
}
function requestThis() {
  if (!design.value) return;
  void router.push({
    path: '/sewee/sew-request',
    query: { fashioner: design.value.fashionerId, design: design.value.id },
  });
}
function viewFashioner() {
  if (!fashioner.value) return;
  void router.push(`/fashioners/${fashioner.value.id}`);
}

onMounted(async () => {
  loading.value = true;
  design.value = await designsApi.detail(route.params.id as string);
  if (design.value) {
    if (design.value.variants?.length) selectedVariant.value = design.value.variants[0].id;
    fashioner.value = await fashionersApi.detail(design.value.fashionerId);
    reviews.value = findProductReviews(design.value.id);
    related.value = relatedDesigns(design.value).map((d) => ({
      id: d.id,
      title: d.title,
      price: d.price,
      swatch: d.swatch,
      imageUrl: d.imageUrl,
      rating: d.rating,
      kind: 'design',
    }));
  }
  loading.value = false;
});
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="design">
    <!-- Fixed-floating nav — chips overlay the carousel, snap at viewport top throughout scroll -->
    <header
      class="fixed top-0 inset-x-0 z-30 px-5 pb-2 flex items-center justify-between"
      style="padding-top: max(0.75rem, env(safe-area-inset-top))"
    >
      <BackButton tone="chip" fallback="/sewee" />
      <button
        class="w-9 h-9 rounded-full bg-white/85 backdrop-blur-md shadow-card grid place-items-center hover:bg-white transition-colors"
        :aria-label="bookmarked ? 'Remove from wishlist' : 'Save to wishlist'"
        @click="toggleBookmark"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4"
          :class="bookmarked ? 'fill-coral stroke-coral' : 'fill-none stroke-navy-1'"
          stroke-width="2"
        >
          <path
            d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"
          />
        </svg>
      </button>
    </header>

    <!-- Image carousel — no overlay text -->
    <ProductCarousel
      :images="images"
      :swatch="design.swatch"
      :alt="design.title"
      ratio="square"
    />

    <!-- Title + Fashion ID + rating row -->
    <section class="px-5 pt-4 pb-3">
      <div class="flex items-center gap-2 mb-1.5">
        <span
          v-if="design.isPremium"
          class="inline-flex items-center gap-1 text-[9px] font-extrabold tracking-wider bg-gold/15 text-gold-dark px-2 py-0.5 rounded-md"
        >
          <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-gold-dark fill-none" stroke-width="2">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
          PLUS PREMIUM
        </span>
        <button
          type="button"
          class="ml-auto text-[10px] font-bold text-navy-4 hover:text-navy-1 flex items-center gap-1.5"
          @click="copyId"
        >
          {{ design.fashionId }}
          <svg
            viewBox="0 0 24 24"
            class="w-3 h-3 stroke-navy-4 fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
        </button>
      </div>
      <h2 class="font-display text-2xl font-extrabold text-ink-1 leading-tight">
        {{ design.title }}
      </h2>
      <div class="flex items-center gap-3 mt-2">
        <RatingStars
          v-if="design.rating != null"
          :value="design.rating"
          :count="design.reviewCount ?? reviews.length"
          size="sm"
        />
        <span v-if="design.soldCount" class="text-[11px] text-ink-3">
          · <span class="font-bold text-ink-1">{{ design.soldCount }}</span> sold
        </span>
      </div>
      <div class="mt-3 flex items-baseline gap-2">
        <span class="font-display text-3xl font-extrabold text-navy-1">
          {{ isPremium ? '——' : formatNaira(design.price) }}
        </span>
        <span class="text-xs text-ink-3">starting price</span>
      </div>
    </section>

    <!-- Variants -->
    <section v-if="design.variants?.length" class="px-5 py-3 border-t border-line">
      <VariantPicker v-model="selectedVariant" :variants="design.variants" label="Color" />
    </section>

    <!-- Fashioner card -->
    <section v-if="fashioner" class="px-5 py-4 border-t border-line">
      <button type="button" class="flex items-center gap-3 w-full text-left" @click="viewFashioner">
        <AppAvatar :name="fashioner.name" size="md" tone="navy" />
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-bold text-ink-1 truncate">{{ fashioner.name }}</span>
            <span
              v-if="fashioner.proSubscriber"
              class="text-[8px] font-extrabold bg-gold text-navy-1 px-1.5 py-0.5 rounded-md tracking-wider"
              >PRO</span
            >
          </div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            ★ {{ fashioner.rating.toFixed(1) }} ({{ fashioner.reviewCount }}) ·
            {{ fashioner.location }}
          </div>
        </div>
        <span class="text-lg text-ink-3">›</span>
      </button>
    </section>

    <!-- About -->
    <section class="px-5 py-5 border-t border-line">
      <h3 class="text-xs font-bold text-ink-3 tracking-wider mb-2">ABOUT THIS DESIGN</h3>
      <p class="text-sm text-ink-2 leading-relaxed">
        Curated piece from <strong class="text-ink-1">{{ fashioner?.name }}</strong
        >. The design is fully bespoke — you'll be measured, fabric selected, and the cut adjusted
        to your body. Use this as a starting point or send the Fashion ID directly to any fashioner.
      </p>
    </section>

    <!-- Reviews -->
    <ProductReviewsSection
      :reviews="reviews"
      :average-rating="design.rating"
      :review-count="design.reviewCount"
    />

    <!-- Related designs -->
    <RelatedProductsRail :items="related" title="More from this fashioner" />

    <div class="h-32" />

    <!-- Sticky CTA -->
    <div
      class="fixed left-0 right-0 bottom-[88px] z-40 px-5 pt-4 pb-3 bg-gradient-to-t from-cream via-cream/95 to-transparent"
    >
      <AppButton v-if="!isPremium" variant="primary" @click="requestThis">
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-white fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
          <path d="M14 2v6h6" />
        </svg>
        Request this design
      </AppButton>
      <AppButton v-else variant="gold">
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-navy-1 fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
        >
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0110 0v4" />
        </svg>
        Unlock with Itta Plus
      </AppButton>
    </div>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Design not found.</main>
</template>
