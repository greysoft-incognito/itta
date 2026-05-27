<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import { sewPostsApi } from '@/services/api/sew-posts';
import { bidsApi } from '@/services/api/bids';
import { useUiStore } from '@/stores/ui';
import { formatBudgetRange, formatNaira, formatTimeAgo } from '@/utils/format';

const ui = useUiStore();
import type { SewPost, Bid } from '@/types/domain';

const router = useRouter();

const route = useRoute();
const post = ref<SewPost | null>(null);
const bids = ref<Bid[]>([]);
const loading = ref(true);

onMounted(async () => {
  loading.value = true;
  post.value = await sewPostsApi.detail(route.params.id as string);
  if (post.value) {
    bids.value = await bidsApi.listForPost(post.value.id);
  }
  loading.value = false;
});

const budgetLabel = computed(() => {
  if (!post.value) return '';
  return post.value.budget.kind === 'open'
    ? 'Open bid — fashioners propose price'
    : formatBudgetRange(post.value.budget.amount, undefined);
});

const sortedBids = computed(() =>
  [...bids.value].sort((a, b) => {
    // shortlisted first, then by amount asc
    const sa = a.status === 'shortlisted' ? 0 : 1;
    const sb = b.status === 'shortlisted' ? 0 : 1;
    if (sa !== sb) return sa - sb;
    return a.amount - b.amount;
  }),
);

async function shortlist(id: string) {
  const updated = await bidsApi.shortlist(id);
  if (updated) {
    bids.value = bids.value.map((b) => (b.id === id ? updated : b));
    ui.toast(`Shortlisted ${updated.fashionerName}`, 'success');
  }
}
async function accept(id: string) {
  const result = await bidsApi.accept(id);
  if (result) {
    if (post.value) bids.value = await bidsApi.listForPost(post.value.id);
    ui.toast(`Accepted ${result.bid.fashionerName} — order created`, 'success');
    await router.push(`/sewee/orders/${result.order.id}`);
  }
}
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="post">
    <!-- Header -->
    <section class="px-5 pt-3 pb-3 sticky top-0 z-50 bg-cream/95 backdrop-blur-md border-b border-line flex items-center justify-between">
      <BackButton fallback="/sewee/posts" />
      <h1 class="text-base font-bold text-ink-1">Sew post</h1>
      <span class="w-9 h-9" />
    </section>

    <!-- Post body -->
    <section class="px-5 py-4 border-b border-line">
      <header class="flex items-center gap-3 mb-3">
        <AppAvatar :name="post.seweeName" size="md" tone="warm" />
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold text-ink-1 truncate">{{ post.seweeName }}</div>
          <div class="text-[11px] text-ink-3">{{ formatTimeAgo(post.createdAt) }} · {{ post.fashionId }}</div>
        </div>
        <span
          :class="[
            'text-[8.5px] font-extrabold px-2.5 py-1 rounded-lg tracking-wider',
            post.budget.kind === 'open' ? 'bg-teal-light text-teal' : 'bg-gold-light text-gold-dark',
          ]"
        >
          {{ post.budget.kind === 'open' ? 'OPEN BID' : formatNaira(post.budget.amount ?? 0, { compact: true }) }}
        </span>
      </header>
      <p class="text-[15px] text-ink-1 leading-relaxed mb-3">{{ post.body }}</p>
      <div class="flex flex-wrap gap-1.5 mb-3">
        <span
          v-for="t in post.tags"
          :key="t"
          class="text-[10px] font-semibold bg-warm text-ink-2 px-2.5 py-1 rounded-md"
        >
          {{ t }}
        </span>
      </div>
      <dl class="grid grid-cols-2 gap-3 text-[12px]">
        <div>
          <dt class="text-ink-3 font-semibold">Budget</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ budgetLabel }}</dd>
        </div>
        <div v-if="post.desiredDeliveryDays">
          <dt class="text-ink-3 font-semibold">Timeline</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ post.desiredDeliveryDays }} days</dd>
        </div>
        <div v-if="post.location">
          <dt class="text-ink-3 font-semibold">Location</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ post.location }}</dd>
        </div>
        <div>
          <dt class="text-ink-3 font-semibold">Bids</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ bids.length }}</dd>
        </div>
      </dl>
    </section>

    <!-- Bids -->
    <section class="px-5 py-4">
      <h2 class="text-sm font-bold text-ink-1 mb-3">
        {{ bids.length }} bid{{ bids.length === 1 ? '' : 's' }} received
      </h2>
      <div v-if="!bids.length" class="text-center text-ink-3 text-sm py-6">No bids yet.</div>
      <ul class="grid gap-2.5">
        <li
          v-for="b in sortedBids"
          :key="b.id"
          :class="[
            'bg-white border-[1.5px] rounded-card p-4 transition-colors',
            b.status === 'accepted'
              ? 'border-teal bg-teal-light/40'
              : b.status === 'declined'
                ? 'border-line opacity-50'
                : b.status === 'shortlisted'
                  ? 'border-gold'
                  : 'border-line',
          ]"
        >
          <header class="flex items-center gap-2.5 mb-2">
            <div
              class="w-10 h-10 rounded-[14px] grid place-items-center font-extrabold text-navy-3 font-display text-base"
              :style="{ background: b.fashionerAvatarSwatch }"
            >
              {{ b.fashionerName.split(' ').map((s) => s[0]).slice(0, 2).join('') }}
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold text-ink-1 flex items-center gap-1.5">
                <span class="truncate">{{ b.fashionerName }}</span>
                <span
                  v-if="b.fashionerProSubscriber"
                  class="text-[8px] font-extrabold bg-gold text-navy-1 px-1.5 py-0.5 rounded-md tracking-wider flex-shrink-0"
                >
                  PRO
                </span>
              </div>
              <div class="text-[11px] text-ink-3">
                ★ {{ b.fashionerRating.toFixed(1) }} · {{ formatTimeAgo(b.createdAt) }}
              </div>
            </div>
            <span
              v-if="b.status === 'shortlisted'"
              class="text-[9px] font-extrabold bg-gold-light text-gold-dark px-2 py-0.5 rounded-md tracking-wider"
              >SHORTLISTED</span
            >
            <span
              v-else-if="b.status === 'accepted'"
              class="text-[9px] font-extrabold bg-teal text-white px-2 py-0.5 rounded-md tracking-wider"
              >ACCEPTED</span
            >
          </header>
          <div class="flex items-end justify-between mb-2.5">
            <div>
              <div class="text-2xl font-extrabold font-display text-navy-1">{{ formatNaira(b.amount) }}</div>
              <div class="text-[11px] text-ink-3 mt-0.5">in {{ b.estimatedDays }} days</div>
            </div>
          </div>
          <p class="text-[13px] text-ink-2 leading-relaxed mb-3">{{ b.message }}</p>
          <div v-if="b.status === 'pending' || b.status === 'shortlisted'" class="flex gap-2">
            <button
              v-if="b.status !== 'shortlisted'"
              type="button"
              class="flex-1 text-xs font-bold border border-line rounded-lg py-2.5 hover:bg-warm transition-colors"
              @click="shortlist(b.id)"
            >
              Shortlist
            </button>
            <button
              type="button"
              class="flex-1 text-xs font-bold bg-navy-1 text-white rounded-lg py-2.5 hover:bg-navy-2 transition-colors"
              @click="accept(b.id)"
            >
              Accept &amp; start
            </button>
          </div>
        </li>
      </ul>
    </section>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Post not found.</main>
</template>
