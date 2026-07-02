<script setup lang="ts">
import { computed, ref } from 'vue';
import TopBar from '@/components/layout/TopBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import RatingStars from '@/components/product/RatingStars.vue';
import { tailorsApi } from '@/services/api/tailors';
import { useRequest } from '@/services/alova';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatTimeAgo } from '@/utils/format';
import type { Review } from '@/types/domain';

const ui = useUiStore();
const auth = useAuthStore();
const { track } = useGamificationTracker();
// The signed-in tailor's reviews — /tailors/:id/reviews resolves by profile id.
const myTailorId = computed(() => auth.activeAccountId ?? '');

const replyDrafts = ref<Record<string, string>>({});
const replyingId = ref<string | null>(null);

const { data: reviews, loading } = useRequest(() => tailorsApi.reviews(myTailorId.value), {
  immediate: !!auth.activeAccountId,
  initialData: [] as Review[],
});

const {
  send: sendReply,
  onSuccess: onReplySuccess,
  onError: onReplyError,
} = useRequest((reviewId: string, reply: string) => tailorsApi.replyToReview(reviewId, reply), {
  immediate: false,
});

onReplySuccess(({ data: updated }) => {
  reviews.value = reviews.value.map((r) => (r.id === updated.id ? updated : r));
  if (replyingId.value === updated.id) replyingId.value = null;
  delete replyDrafts.value[updated.id];
  track('review-replied', {
    forRole: 'tailor',
    key: `reply-${updated.id}`,
  });
  ui.toast('Reply posted', 'success');
});

onReplyError(() => ui.toast('Could not post reply', 'error'));

const avgRating = computed(() => {
  if (!reviews.value.length) return 0;
  return reviews.value.reduce((s, r) => s + r.rating, 0) / reviews.value.length;
});
const pendingCount = computed(() => reviews.value.filter((r) => !r.providerReply).length);

// Star-bucket distribution (5★ → 1★) — same histogram the client-facing
// ProductReviewsSection shows, so the reputation picture matches.
const buckets = computed(() => {
  const out = [0, 0, 0, 0, 0];
  for (const r of reviews.value) {
    const k = Math.max(1, Math.min(5, Math.round(r.rating)));
    out[5 - k] += 1;
  }
  return out; // out[0] = 5-star count, out[4] = 1-star
});
const maxBucket = computed(() => Math.max(1, ...buckets.value));

function submitReply(review: Review) {
  const text = (replyDrafts.value[review.id] ?? '').trim();
  if (!text) return;
  void sendReply(review.id, text);
}
</script>

<template>
  <TopBar title="Reviews" back-fallback="/tailor" />

  <!-- Summary -->
  <section
    v-if="!loading && reviews.length"
    class="px-5 py-4 flex items-center gap-4 border-b border-line bg-white"
  >
    <div class="text-center shrink-0">
      <div class="font-display text-4xl font-bold text-navy-1 leading-none">
        {{ avgRating.toFixed(1) }}
      </div>
      <RatingStars :value="avgRating" size="md" :show-value="false" class="justify-center mt-1" />
      <div class="text-[10px] text-ink-3 mt-0.5">
        {{ reviews.length }} reviews<span v-if="pendingCount">
          · {{ pendingCount }} to reply</span
        >
      </div>
    </div>
    <!-- Star histogram, same 5★→1★ gold bars as the client product page -->
    <div class="flex-1 grid gap-1">
      <div v-for="(c, i) in buckets" :key="i" class="flex items-center gap-2">
        <span class="text-[10px] text-ink-3 w-3 text-right tabular-nums">{{ 5 - i }}</span>
        <svg viewBox="0 0 24 24" class="w-2.5 h-2.5 fill-gold shrink-0" aria-hidden="true">
          <path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
          />
        </svg>
        <div class="flex-1 h-1.5 rounded-full bg-warm overflow-hidden">
          <div
            class="h-full bg-gold transition-all duration-500"
            :style="{ width: `${(c / maxBucket) * 100}%` }"
          />
        </div>
        <span class="text-[10px] text-ink-3 w-6 text-right tabular-nums">{{ c }}</span>
      </div>
    </div>
  </section>

  <section>
    <template v-if="loading">
      <div v-for="i in 3" :key="i" class="bg-white border-b border-line/50 px-5 py-3.5">
        <div class="flex items-center gap-2.5 mb-2">
          <AppSkeleton w="w-8" h="h-8" rounded="full" />
          <div class="flex-1">
            <AppSkeleton w="w-1/3" h="h-3" />
            <AppSkeleton w="w-1/4" h="h-2.5" class="mt-1" />
          </div>
        </div>
        <AppSkeleton w="w-full" h="h-3" />
        <AppSkeleton w="w-2/3" h="h-3" class="mt-1.5" />
      </div>
    </template>

    <AppEmptyState
      v-else-if="!reviews.length"
      icon="notifications"
      title="No reviews yet"
      body="Once you complete orders, customers can leave reviews here. Replies build trust with future Clients."
    />

    <article
      v-for="r in reviews"
      v-else
      :key="r.id"
      class="bg-white border-b border-line/50 px-5 py-3.5"
    >
      <header class="flex items-center gap-2.5 mb-2">
        <AppAvatar :initials="r.clientInitials" size="sm" shape="circle" tone="warm" no-image />
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold text-ink-1 truncate">{{ r.clientName }}</div>
          <div class="flex items-center gap-1 mt-0.5">
            <RatingStars :value="r.rating" size="sm" :show-value="false" />
            <span class="text-[10px] text-ink-3 ml-1">{{ formatTimeAgo(r.createdAt) }}</span>
          </div>
        </div>
        <span
          v-if="r.garmentTag"
          class="text-[10px] font-semibold bg-warm text-ink-2 px-2.5 py-1 rounded-md"
        >
          {{ r.garmentTag }}
        </span>
      </header>
      <p class="text-[13px] text-ink-2 leading-relaxed">{{ r.body }}</p>

      <!-- Existing reply -->
      <div v-if="r.providerReply" class="mt-2.5 pl-3 border-l-2 border-gold">
        <div class="text-[10px] font-bold text-gold-dark tracking-wider mb-0.5">YOUR REPLY</div>
        <p class="text-[12px] text-ink-2 leading-relaxed">{{ r.providerReply }}</p>
      </div>

      <!-- Reply composer -->
      <template v-else>
        <button
          v-if="replyingId !== r.id"
          type="button"
          class="mt-2.5 text-[12px] font-bold text-navy-1"
          @click="replyingId = r.id"
        >
          Reply →
        </button>
        <div v-else class="mt-2.5">
          <textarea
            v-model="replyDrafts[r.id]"
            rows="2"
            placeholder="Thank the customer or address their feedback…"
            class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
          />
          <div class="flex gap-2 mt-2">
            <button
              type="button"
              class="flex-1 text-xs font-bold bg-navy-1 text-white rounded-lg py-2.5 hover:bg-navy-2 transition-colors disabled:opacity-50"
              :disabled="!(replyDrafts[r.id] ?? '').trim()"
              @click="submitReply(r)"
            >
              Post reply
            </button>
            <button
              type="button"
              class="px-4 text-xs font-bold text-ink-3 hover:text-ink-1 transition-colors"
              @click="replyingId = null"
            >
              Cancel
            </button>
          </div>
        </div>
      </template>
    </article>
  </section>
</template>
