<script setup lang="ts">
import { computed, ref } from 'vue';
import BackButton from '@/components/layout/BackButton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { creatorsApi } from '@/services/api/creators';
import { useRequest } from '@/services/alova';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatTimeAgo } from '@/utils/format';
import type { Review } from '@/types/domain';

const ui = useUiStore();
const auth = useAuthStore();
const { track } = useGamificationTracker();
// The signed-in creator's reviews — /creators/:id/reviews resolves by profile id.
const myCreatorId = computed(() => auth.activeAccountId ?? '');

const replyDrafts = ref<Record<string, string>>({});
const replyingId = ref<string | null>(null);

const { data: reviews, loading } = useRequest(() => creatorsApi.reviews(myCreatorId.value), {
  immediate: !!auth.activeAccountId,
  initialData: [] as Review[],
});

const {
  send: sendReply,
  onSuccess: onReplySuccess,
  onError: onReplyError,
} = useRequest((reviewId: string, reply: string) => creatorsApi.replyToReview(reviewId, reply), {
  immediate: false,
});

onReplySuccess(({ data: updated }) => {
  reviews.value = reviews.value.map((r) => (r.id === updated.id ? updated : r));
  if (replyingId.value === updated.id) replyingId.value = null;
  delete replyDrafts.value[updated.id];
  track('review-replied', {
    forRole: 'creator',
    key: `reply-${updated.id}`,
  });
  ui.toast('Reply posted', 'success');
});

onReplyError(() => ui.toast('Could not post reply', 'error'));

const avgRating = computed(() => {
  if (!reviews.value.length) return 0;
  return reviews.value.reduce((s, r) => s + r.rating, 0) / reviews.value.length;
});
const pendingCount = computed(() => reviews.value.filter((r) => !r.creatorReply).length);

function stars(n: number) {
  return Array.from({ length: 5 }, (_, i) => i < Math.round(n));
}

function submitReply(review: Review) {
  const text = (replyDrafts.value[review.id] ?? '').trim();
  if (!text) return;
  void sendReply(review.id, text);
}
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/creator" />
    <h1 class="text-base font-bold text-ink-1">Reviews</h1>
    <span class="w-9 h-9" />
  </section>

  <!-- Summary -->
  <section
    v-if="!loading && reviews.length"
    class="px-5 py-4 flex items-center gap-4 border-b border-line"
  >
    <div class="font-display text-4xl font-extrabold text-navy-1">{{ avgRating.toFixed(1) }}</div>
    <div>
      <div class="flex gap-0.5 text-gold mb-1">
        <svg
          v-for="(filled, i) in stars(avgRating)"
          :key="i"
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-gold"
          :class="filled ? 'fill-gold' : 'fill-none'"
          stroke-width="2"
        >
          <polygon
            points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
          />
        </svg>
      </div>
      <div class="text-xs text-ink-3 font-semibold">
        {{ reviews.length }} reviews<span v-if="pendingCount">
          · {{ pendingCount }} awaiting reply</span
        >
      </div>
    </div>
  </section>

  <section>
    <template v-if="loading">
      <div v-for="i in 3" :key="i" class="bg-white border-b border-line/50 px-5 py-3.5">
        <AppSkeleton w="w-1/3" h="h-3" />
        <AppSkeleton w="w-full" h="h-3" class="mt-2" />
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
        <div
          class="w-9 h-9 rounded-full bg-warm grid place-items-center text-xs font-extrabold text-navy-3"
        >
          {{ r.clientInitials }}
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold text-ink-1 truncate">{{ r.clientName }}</div>
          <div class="flex items-center gap-1 mt-0.5">
            <svg
              v-for="(filled, i) in stars(r.rating)"
              :key="i"
              viewBox="0 0 24 24"
              class="w-3 h-3 stroke-gold"
              :class="filled ? 'fill-gold' : 'fill-none'"
              stroke-width="2"
            >
              <polygon
                points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
              />
            </svg>
            <span class="text-[10px] text-ink-3 ml-1">{{ formatTimeAgo(r.createdAt) }}</span>
          </div>
        </div>
        <span
          v-if="r.garmentTag"
          class="text-[10px] font-semibold bg-warm text-ink-2 px-2 py-0.5 rounded-md"
        >
          {{ r.garmentTag }}
        </span>
      </header>
      <p class="text-[13px] text-ink-2 leading-relaxed">{{ r.body }}</p>

      <!-- Existing reply -->
      <div v-if="r.creatorReply" class="mt-2.5 pl-3 border-l-2 border-gold">
        <div class="text-[10px] font-bold text-gold-dark tracking-wider mb-0.5">YOUR REPLY</div>
        <p class="text-[12px] text-ink-2 leading-relaxed">{{ r.creatorReply }}</p>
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
            class="w-full bg-white border-[1.5px] border-line rounded-btn px-3 py-2 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
          />
          <div class="flex gap-2 mt-2">
            <button
              type="button"
              class="flex-1 text-xs font-bold bg-navy-1 text-white rounded-lg py-2.5 disabled:opacity-40"
              :disabled="!(replyDrafts[r.id] ?? '').trim()"
              @click="submitReply(r)"
            >
              Post reply
            </button>
            <button
              type="button"
              class="px-4 text-xs font-bold text-ink-3"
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
