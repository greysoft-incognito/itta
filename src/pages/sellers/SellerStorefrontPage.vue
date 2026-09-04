<script setup lang="ts">
// Public seller storefront.
//
// Sellers had no public page at all: `sellersApi.detail`/`.reviews`/
// `.detailByHandle` were written and never called, there was no route, and a
// buyer saw "by {sellerName}" as plain text. Their reviews were collected and
// displayed nowhere, and SellerProfileEditorPage edited a profile no one
// could view. Tailors have three routes for this; sellers had none.
//
// Two things this page deliberately does NOT do, because the backend can't
// support them yet (BACKEND_TODO §8.ad):
//   - list the seller's own products: /marketplace ignores sellerId/providerId
//   - offer a follow button: the follow graph covers tailors and clients only
// Neither is faked. The products section says plainly that browsing their
// full range isn't wired yet rather than rendering an empty grid that would
// read as "this seller has nothing".
defineOptions({ name: 'SellerStorefrontPage' });
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import { sellersApi, type SellerReviewsSummary } from '@/services/api/sellers';
import { useUiStore } from '@/stores/ui';
import { isServerGap, toastUserError } from '@/utils/user-error';
import { formatTimeAgo } from '@/utils/format';
import type { Seller } from '@/types/domain';

const route = useRoute();
const ui = useUiStore();

const seller = ref<Seller | null>(null);
const reviews = ref<SellerReviewsSummary | null>(null);
const loading = ref(true);
const notFound = ref(false);

/** `/sellers/@handle` resolves by username, `/sellers/:id` by profile id. */
const handle = computed(() => (route.params.handle as string | undefined) ?? null);
const sellerId = computed(() => (route.params.id as string | undefined) ?? null);

async function load(): Promise<void> {
  loading.value = true;
  notFound.value = false;
  try {
    seller.value = handle.value
      ? await sellersApi.detailByHandle(handle.value)
      : await sellersApi.detail(sellerId.value!);
  } catch (err) {
    // A missing seller is a 404, not an error to shout about.
    if (isServerGap(err)) {
      notFound.value = true;
      loading.value = false;
      return;
    }
    toastUserError(ui, err, "Couldn't load that seller.", 'seller:storefront');
    notFound.value = true;
    loading.value = false;
    return;
  }
  loading.value = false;

  // Reviews are secondary: a failure here must not take the page down.
  try {
    reviews.value = await sellersApi.reviews(seller.value.id);
  } catch {
    reviews.value = null;
  }
}
watch(() => [route.params.id, route.params.handle], load, { immediate: true });

const stats = computed(() => {
  const s = seller.value;
  if (!s) return [];
  return [
    { label: 'Rating', value: s.rating ? s.rating.toFixed(1) : '—' },
    { label: 'Orders shipped', value: String(s.fulfilledCount ?? 0) },
    {
      label: 'Ships in',
      value: s.avgFulfilmentDays ? `${s.avgFulfilmentDays}d` : '—',
    },
  ];
});
</script>

<template>
  <TopBar title="Seller" back-fallback="/marketplace" />

  <section v-if="loading" class="px-5 py-5 grid gap-3">
    <AppSkeleton class="h-24 rounded-card" />
    <AppSkeleton class="h-16 rounded-card" />
  </section>

  <NotFoundState
    v-else-if="notFound || !seller"
    title="Seller not found"
    body="This storefront may have been removed, or the link is out of date."
  />

  <template v-else>
    <!-- Identity -->
    <section class="px-5 py-5 bg-white border-b border-cui-line">
      <div class="flex items-start gap-3.5">
        <AppAvatar :name="seller.businessName || seller.name" :src="seller.avatarUrl" size="lg" />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <h1 class="font-display text-xl text-cui-ink leading-tight truncate">
              {{ seller.businessName || seller.name }}
            </h1>
            <span
              v-if="seller.verifiedTier"
              class="text-[10px] font-bold px-1.5 py-0.5 rounded text-cui-ok bg-cui-ok/10 shrink-0"
            >
              VERIFIED
            </span>
          </div>
          <p v-if="seller.name && seller.businessName" class="text-xs text-cui-mute mt-0.5">
            {{ seller.name }}
          </p>
          <p v-if="seller.location" class="text-xs text-cui-body mt-0.5 truncate">
            {{ seller.location }}
          </p>
        </div>
      </div>

      <p v-if="seller.bio" class="text-sm text-cui-body mt-3 leading-relaxed">{{ seller.bio }}</p>

      <div v-if="seller.categories?.length" class="flex flex-wrap gap-1.5 mt-3">
        <span
          v-for="c in seller.categories"
          :key="c"
          class="text-[11px] font-bold px-2 py-1 rounded-btn bg-cui-panel text-cui-body"
        >
          {{ c }}
        </span>
      </div>
    </section>

    <!-- Track record -->
    <section class="px-5 py-4 bg-white border-b border-cui-line grid grid-cols-3 gap-2.5">
      <div v-for="s in stats" :key="s.label">
        <div class="text-[11px] text-cui-mute font-bold tracking-wide uppercase">{{ s.label }}</div>
        <div class="text-sm font-bold text-cui-ink mt-0.5 tabular-nums">{{ s.value }}</div>
      </div>
    </section>

    <!-- Their range. We cannot filter the marketplace by seller yet
         (§8.ad), so point at the marketplace instead of rendering an empty
         grid that would read as "this seller stocks nothing". -->
    <section class="px-5 py-4 bg-white border-b border-cui-line">
      <h2 class="text-sm font-bold text-cui-ink">Their range</h2>
      <p class="text-xs text-cui-body mt-1 leading-relaxed">
        Browsing a single seller's full range isn't available yet. Their items appear
        in the marketplace alongside everyone else's.
      </p>
      <RouterLink
        to="/marketplace"
        class="inline-block text-xs font-bold text-cui-accent mt-2"
      >
        Browse the marketplace →
      </RouterLink>
    </section>

    <!-- Reviews -->
    <section v-if="reviews?.reviews?.length" class="px-5 py-4 bg-white">
      <div class="flex items-baseline justify-between mb-2">
        <h2 class="text-sm font-bold text-cui-ink">Reviews</h2>
        <span class="text-xs text-cui-mute tabular-nums">
          {{ reviews.ratingAverage?.toFixed(1) }} · {{ reviews.ratingCount }}
        </span>
      </div>
      <article
        v-for="r in reviews.reviews.slice(0, 10)"
        :key="r.id"
        class="py-3 border-b border-cui-line last:border-0"
      >
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold text-cui-ink">{{ r.userName }}</span>
          <span class="text-[11px] text-cui-warn tabular-nums">{{ '★'.repeat(r.rating) }}</span>
          <span class="text-[11px] text-cui-mute ml-auto">{{ formatTimeAgo(r.createdAt) }}</span>
        </div>
        <p v-if="r.body" class="text-sm text-cui-body mt-1 leading-relaxed">{{ r.body }}</p>
        <p v-if="r.productName" class="text-[11px] text-cui-mute mt-1">on {{ r.productName }}</p>
      </article>
    </section>

    <p v-else class="px-5 py-4 text-xs text-cui-mute">No reviews yet.</p>
  </template>
</template>
