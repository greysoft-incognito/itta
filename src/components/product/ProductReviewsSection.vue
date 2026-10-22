<script setup lang="ts">
// Reviews block for a product detail page. Shows the summary header (avg + count),
// the most recent N reviews, and an expand/collapse toggle when there are more.
import { computed, ref } from 'vue';
import RatingStars from './RatingStars.vue';
import { formatTimeAgo } from '@/utils/format';
import type { ProductReview } from '@/types/domain';

interface Props {
  reviews: ProductReview[];
  averageRating?: number | null; // optional override (e.g. from the product record)
  reviewCount?: number | null;
  initialCount?: number;
}
const props = withDefaults(defineProps<Props>(), {
  averageRating: null,
  reviewCount: null,
  initialCount: 3,
});

const expanded = ref(false);

const avg = computed(() => {
  if (props.averageRating != null) return props.averageRating;
  if (!props.reviews.length) return 0;
  return props.reviews.reduce((s, r) => s + r.rating, 0) / props.reviews.length;
});
const totalCount = computed(() => props.reviewCount ?? props.reviews.length);
const shown = computed(() =>
  expanded.value ? props.reviews : props.reviews.slice(0, props.initialCount),
);
const hasMore = computed(() => props.reviews.length > props.initialCount);

// Star-bucket distribution (5★ → 1★) for the histogram.
const buckets = computed(() => {
  const out = [0, 0, 0, 0, 0];
  for (const r of props.reviews) {
    const k = Math.max(1, Math.min(5, Math.round(r.rating)));
    out[5 - k] += 1;
  }
  return out; // out[0] = 5-star count, out[4] = 1-star
});
const maxBucket = computed(() => Math.max(1, ...buckets.value));
</script>

<template>
  <section class="px-5 py-5 border-t border-cui-line">
    <header class="flex items-baseline justify-between mb-3">
      <h2 class="text-sm font-bold text-cui-ink">Reviews</h2>
      <span class="text-[11px] text-cui-mute">{{ totalCount }} total</span>
    </header>

    <!-- Summary -->
    <div v-if="reviews.length" class="flex items-center gap-4 mb-4">
      <div class="text-center shrink-0">
        <div class="font-display text-4xl font-bold text-cui-ink leading-none">
          {{ avg.toFixed(1) }}
        </div>
        <RatingStars :value="avg" :show-value="false" size="md" class="justify-center mt-1" />
        <div class="text-[10px] text-cui-mute mt-0.5">{{ totalCount }} reviews</div>
      </div>
      <div class="flex-1 grid gap-1">
        <div v-for="(c, i) in buckets" :key="i" class="flex items-center gap-2">
          <span class="text-[10px] text-cui-mute w-3 text-right tabular-nums">{{ 5 - i }}</span>
          <svg viewBox="0 0 24 24" class="w-2.5 h-2.5 fill-cui-accent shrink-0" aria-hidden="true">
            <path
              d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
            />
          </svg>
          <div class="flex-1 h-1.5 rounded-full bg-cui-panel overflow-hidden">
            <div
              class="h-full bg-cui-accent transition-all duration-500"
              :style="{ width: `${(c / maxBucket) * 100}%` }"
            />
          </div>
          <span class="text-[10px] text-cui-mute w-6 text-right tabular-nums">{{ c }}</span>
        </div>
      </div>
    </div>

    <!-- Reviews list -->
    <ul v-if="shown.length" class="grid gap-3">
      <li v-for="r in shown" :key="r.id" class="bg-white border border-cui-line rounded-card p-3.5">
        <header class="flex items-center gap-2.5 mb-1.5">
          <div
            class="w-8 h-8 rounded-full bg-cui-panel grid place-items-center text-xs font-bold text-cui-ink"
          >
            {{ r.userInitials }}
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-[12px] font-bold text-cui-ink truncate">{{ r.userName }}</div>
            <div class="flex items-center gap-2 mt-0.5">
              <RatingStars :value="r.rating" :show-value="false" size="sm" />
              <span class="text-[10px] text-cui-mute">{{ formatTimeAgo(r.createdAt) }}</span>
            </div>
          </div>
        </header>
        <p class="text-[13px] text-cui-body leading-relaxed">{{ r.body }}</p>
      </li>
    </ul>
    <div v-else class="text-center text-cui-mute text-sm py-6">No reviews yet.</div>

    <button
      v-if="hasMore"
      type="button"
      class="mt-3 w-full text-xs font-bold text-cui-accent border border-cui-line rounded-btn py-2.5 hover:bg-cui-panel transition-colors"
      @click="expanded = !expanded"
    >
      {{ expanded ? 'Show fewer' : `Show all ${reviews.length} reviews` }}
    </button>
  </section>
</template>
