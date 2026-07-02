<script setup lang="ts">
import { computed, ref } from 'vue';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorStars from '@/components/tailor/TailorStars.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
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
  loading: posting,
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
  if (!text || posting.value) return;
  void sendReply(review.id, text);
}
</script>

<template>
  <TailorTopBar title="Reviews" to="/tailor" />

  <!-- ═══ Reputation summary ═══ -->
  <section v-if="!loading && reviews.length" class="px-5 py-6 flex items-center gap-6">
    <div class="text-center shrink-0">
      <div class="tui-display tabular-nums">{{ avgRating.toFixed(1) }}</div>
      <TailorStars :value="avgRating" :size="14" class="mt-1" />
      <div class="tui-cap mt-1 tabular-nums">
        {{ reviews.length }} review{{ reviews.length === 1 ? '' : 's' }}
        <span v-if="pendingCount" class="text-tui-accent font-semibold">
          · {{ pendingCount }} to reply</span
        >
      </div>
    </div>
    <!-- 5★ → 1★ histogram, indigo on panel tracks -->
    <div class="flex-1 grid gap-1.5">
      <div v-for="(c, i) in buckets" :key="i" class="flex items-center gap-2">
        <span class="tui-cap w-3 text-right tabular-nums">{{ 5 - i }}</span>
        <div class="flex-1 h-1.5 rounded-full bg-tui-panel overflow-hidden">
          <div
            class="h-full rounded-full bg-tui-accent transition-all duration-500"
            :style="{ width: `${(c / maxBucket) * 100}%` }"
          />
        </div>
        <span class="tui-cap w-6 text-right tabular-nums">{{ c }}</span>
      </div>
    </div>
  </section>

  <!-- ═══ Reviews ═══ -->
  <section class="pb-8">
    <template v-if="loading">
      <div v-for="i in 3" :key="i" class="px-5 py-4 border-b border-tui-line">
        <div class="flex items-center gap-3">
          <div class="tui-skeleton w-9 h-9 rounded-full" />
          <div class="flex-1 space-y-2">
            <div class="tui-skeleton h-3 w-1/3" />
            <div class="tui-skeleton h-3 w-1/4" />
          </div>
        </div>
        <div class="tui-skeleton h-3 w-full mt-4" />
        <div class="tui-skeleton h-3 w-2/3 mt-2" />
      </div>
    </template>

    <div v-else-if="!reviews.length" class="flex flex-col items-center text-center px-5 py-16">
      <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon name="star" :size="28" />
      </div>
      <h2 class="tui-h2 mt-4">No reviews yet</h2>
      <p class="tui-body mt-1 max-w-[280px]">
        Once you complete orders, customers can leave reviews here. Replies build trust with future
        clients.
      </p>
    </div>

    <article v-for="r in reviews" v-else :key="r.id" class="px-5 py-4 border-b border-tui-line">
      <header class="flex items-center gap-3">
        <AppAvatar :initials="r.clientInitials" size="sm" shape="circle" tone="tui" />
        <div class="min-w-0 flex-1">
          <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
            {{ r.clientName }}
          </div>
          <div class="flex items-center gap-2 mt-0.5">
            <TailorStars :value="r.rating" :size="12" />
            <span class="tui-cap">{{ formatTimeAgo(r.createdAt) }}</span>
          </div>
        </div>
        <span v-if="r.garmentTag" class="tui-chip tui-chip-neutral shrink-0">
          {{ r.garmentTag }}
        </span>
      </header>
      <p class="tui-body mt-3">{{ r.body }}</p>

      <!-- Existing reply — same quote idiom as S4/S8 -->
      <div v-if="r.providerReply" class="tui-panel-card !py-3 mt-3">
        <div class="tui-eyebrow">Your reply</div>
        <p class="tui-body mt-1">{{ r.providerReply }}</p>
      </div>

      <!-- Reply composer -->
      <template v-else>
        <button
          v-if="replyingId !== r.id"
          type="button"
          class="tui-btn tui-btn-ghost tui-btn-sm mt-2 -ml-3"
          @click="replyingId = r.id"
        >
          Reply
          <TIcon name="chevron-right" :size="14" />
        </button>
        <div v-else class="mt-3">
          <textarea
            v-model="replyDrafts[r.id]"
            rows="2"
            placeholder="Thank the customer or address their feedback…"
            class="tui-textarea"
          />
          <div class="flex gap-2 mt-3">
            <button
              type="button"
              class="tui-btn tui-btn-primary tui-btn-md flex-1"
              :disabled="!(replyDrafts[r.id] ?? '').trim() || posting"
              @click="submitReply(r)"
            >
              <span v-if="posting" class="tui-spin" />
              <template v-else>Post reply</template>
            </button>
            <button
              type="button"
              class="tui-btn tui-btn-ghost tui-btn-md"
              :disabled="posting"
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
