<script setup lang="ts">
// Browse all bids the current Client has shortlisted across their own posts.
// Tapping a row jumps into the underlying sew post so the Client can review
// it in context and accept. Pre-acceptance chat between Client and Tailor
// is intentionally not supported, see DisputeThreadPage for post-acceptance
// admin-mediated contact.
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { bidsApi } from '@/services/api/bids';
import { sewPostsApi } from '@/services/api/sew-posts';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { Bid, SewPost } from '@/types/domain';

const router = useRouter();

interface Row {
  bid: Bid;
  post: SewPost | undefined;
}

// Shortlisted bids across all the client's own posts (bare Bid[]).
const { data: bids, send: reloadBids } = useRequest(() => bidsApi.shortlistedForClient(), {
  immediate: true,
  initialData: [],
});

// Fetch the client's posts once so each bid's post can be resolved from a map
// instead of issuing one detail request per bid (avoids N+1).
const { data: posts, send: reloadPosts } = useRequest(() => sewPostsApi.mine(), {
  immediate: true,
  initialData: [],
});

const postsById = computed(() => {
  const map = new Map<string, SewPost>();
  for (const post of posts.value) map.set(post.id, post);
  return map;
});

// A bid whose post isn't in `mine` still renders (post is undefined → the
// post-preview button just doesn't show, per the v-if in the template).
const rows = computed<Row[]>(() =>
  bids.value
    // Only bids still awaiting a decision belong here, accepted ones
    // live on the order, declined ones are gone. Mirrors the profile
    // page's shortlist count so the two never disagree.
    .filter((bid) => bid.status === 'shortlisted')
    .map((bid) => ({
      bid,
      post: postsById.value.get(bid.postId),
    })),
);

function openPost(postId: string) {
  void router.push(`/client/posts/${postId}`);
}

function openRow(r: Row) {
  if (r.post) openPost(r.post.id);
}

usePageRefresh(() => Promise.all([reloadBids(), reloadPosts()]));
</script>

<template>
  <TopBar title="Shortlisted" back-fallback="/client/profile" />

  <section class="px-5 pt-3 pb-2 bg-white">
    <p class="text-sm text-cui-body leading-relaxed">
      Tailors you're considering. Tap any to review the bid in context and decide.
    </p>
  </section>

  <section v-if="rows.length" class="pb-10 bg-white">
    <article
      v-for="r in rows"
      :key="r.bid.id"
      class="bg-white border-b border-cui-line px-5 py-3.5 cursor-pointer hover:bg-cui-panel transition-colors"
      @click="openRow(r)"
    >
      <header class="flex items-start gap-2.5 mb-2.5">
        <div
          class="w-10 h-10 rounded-[14px] grid place-items-center font-bold text-cui-slate font-display text-base flex-shrink-0"
          :style="{ background: r.bid.providerAvatarSwatch }"
        >
          {{
            r.bid.providerName
              .split(' ')
              .map((s) => s[0])
              .slice(0, 2)
              .join('')
          }}
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="text-sm font-bold text-cui-ink truncate">{{ r.bid.providerName }}</span>
            <span
              v-if="r.bid.providerProSubscriber"
              class="text-xs font-medium bg-cui-accent/10 text-cui-accent-deep px-1.5 py-0.5 rounded-md tracking-wide flex-shrink-0"
              >PRO</span
            >
          </div>
          <div class="text-xs text-cui-mute mt-0.5 truncate">
            ★ {{ r.bid.providerRating.toFixed(1) }} · {{ formatTimeAgo(r.bid.createdAt) }}
          </div>
        </div>
        <span
          class="text-xs font-medium bg-cui-accent/10 text-cui-accent-deep px-2 py-0.5 rounded-md tracking-wide flex-shrink-0"
          >SHORTLISTED</span
        >
      </header>

      <div class="flex items-end justify-between gap-3 mb-2.5">
        <div class="min-w-0">
          <div class="text-xl font-bold font-display text-cui-ink tabular-nums">
            {{ formatNaira(r.bid.amount) }}
          </div>
          <div class="text-xs text-cui-mute mt-0.5">in {{ r.bid.estimatedDays }} days</div>
        </div>
        <span class="text-xs font-semibold text-cui-accent flex-shrink-0">Review ›</span>
      </div>

      <p class="text-sm text-cui-body leading-relaxed line-clamp-2 break-words">
        {{ r.bid.message }}
      </p>

      <button
        v-if="r.post"
        type="button"
        class="mt-3 pt-2.5 border-t border-cui-line w-full text-left text-xs text-cui-mute flex items-center gap-1.5 min-w-0 hover:text-cui-ink transition-colors"
        @click.stop="openPost(r.post.id)"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-3 h-3 stroke-current fill-none flex-shrink-0"
          stroke-width="2"
        >
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
        <span class="truncate min-w-0">{{ r.post.body }}</span>
      </button>
    </article>
  </section>

  <AppEmptyState
    v-else
    icon="posts"
    title="No shortlisted bids yet"
    body="When you shortlist a bid, it shows up here for you to review and accept."
  />
</template>
