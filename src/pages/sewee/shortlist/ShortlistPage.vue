<script setup lang="ts">
// Browse all bids the current Sewee has shortlisted across their own posts.
// Each row taps through to the bid's pre-acceptance chat.
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import { shortlistedBidsForSewee, findSewPost } from '@/data/mock';
import { useAuthStore } from '@/stores/auth';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { Bid, SewPost } from '@/types/domain';

const router = useRouter();
const auth = useAuthStore();

interface Row {
  bid: Bid;
  post: SewPost | undefined;
}

const rows = ref<Row[]>([]);

onMounted(() => {
  if (!auth.user) return;
  rows.value = shortlistedBidsForSewee(auth.user.id).map((bid) => ({
    bid,
    post: findSewPost(bid.postId),
  }));
});

function openChat(bidId: string) {
  void router.push(`/sewee/bids/${bidId}/messages`);
}
function openPost(postId: string) {
  void router.push(`/sewee/posts/${postId}`);
}
</script>

<template>
  <TopBar title="Shortlisted" back-fallback="/sewee/profile" />

  <section class="px-5 pt-3 pb-2">
    <p class="text-sm text-ink-2 leading-relaxed">
      Fashioners you're considering. Tap any to chat before you accept.
    </p>
  </section>

  <section v-if="rows.length" class="px-5 grid gap-2.5 pb-10">
    <article
      v-for="r in rows"
      :key="r.bid.id"
      class="bg-white border-[1.5px] border-gold rounded-card p-4 shadow-card cursor-pointer hover:bg-gold-light/40 transition-colors"
      @click="openChat(r.bid.id)"
    >
      <header class="flex items-start gap-2.5 mb-2.5">
        <div
          class="w-10 h-10 rounded-[14px] grid place-items-center font-extrabold text-navy-3 font-display text-base flex-shrink-0"
          :style="{ background: r.bid.fashionerAvatarSwatch }"
        >
          {{
            r.bid.fashionerName
              .split(' ')
              .map((s) => s[0])
              .slice(0, 2)
              .join('')
          }}
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-bold text-ink-1 truncate">{{ r.bid.fashionerName }}</span>
            <span
              v-if="r.bid.fashionerProSubscriber"
              class="text-[8px] font-extrabold bg-gold text-navy-1 px-1.5 py-0.5 rounded-md tracking-wider flex-shrink-0"
              >PRO</span
            >
          </div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            ★ {{ r.bid.fashionerRating.toFixed(1) }} · {{ formatTimeAgo(r.bid.createdAt) }}
          </div>
        </div>
        <span
          class="text-[9px] font-extrabold bg-gold-light text-gold-dark px-2 py-0.5 rounded-md tracking-wider flex-shrink-0"
          >SHORTLIST</span
        >
      </header>

      <div class="flex items-end justify-between mb-2.5">
        <div>
          <div class="text-xl font-extrabold font-display text-navy-1">
            {{ formatNaira(r.bid.amount) }}
          </div>
          <div class="text-[11px] text-ink-3 mt-0.5">in {{ r.bid.estimatedDays }} days</div>
        </div>
        <span
          class="inline-flex items-center gap-1 text-[11px] font-bold text-navy-1 bg-warm border border-line rounded-btn px-2.5 py-1.5"
        >
          <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-navy-1 fill-none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
          Chat
        </span>
      </div>

      <p class="text-[12.5px] text-ink-2 leading-relaxed line-clamp-2">{{ r.bid.message }}</p>

      <footer
        v-if="r.post"
        class="mt-3 pt-2.5 border-t border-line text-[11px] text-ink-3 flex items-center gap-1.5 truncate"
        @click.stop="openPost(r.post!.id)"
      >
        <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-ink-3 fill-none flex-shrink-0" stroke-width="2">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
        <span class="truncate hover:underline cursor-pointer">{{ r.post.body }}</span>
      </footer>
    </article>
  </section>

  <AppEmptyState
    v-else
    icon="posts"
    title="No shortlisted bids yet"
    body="When you tap Shortlist on a bid, it'll show up here and we'll open a chat with the fashioner."
  />
</template>
