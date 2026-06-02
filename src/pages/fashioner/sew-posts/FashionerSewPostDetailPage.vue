<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { sewPostsApi } from '@/services/api/sew-posts';
import { bidsApi } from '@/services/api/bids';
import { fashionersApi } from '@/services/api/fashioners';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { fashionerEligibility } from '@/utils/discovery';
import { formatBudgetRange, formatNaira, formatTimeAgo } from '@/utils/format';
import type { SewPost, Bid, Fashioner } from '@/types/domain';

const route = useRoute();
const auth = useAuthStore();
const ui = useUiStore();
const { track } = useGamificationTracker();

const post = ref<SewPost | null>(null);
const bids = ref<Bid[]>([]);
const me = ref<Fashioner | null>(null);
const loading = ref(true);

const showBidSheet = ref(false);
const bidAmount = ref('');
const bidDays = ref('');
const bidMessage = ref('');
const submitting = ref(false);

onMounted(async () => {
  loading.value = true;
  post.value = await sewPostsApi.detail(route.params.id as string);
  if (post.value) {
    bids.value = await bidsApi.listForPost(post.value.id);
  }
  // Pretend the logged-in fashioner is fash-001
  me.value = await fashionersApi.detail('fash-001');
  loading.value = false;
});

const myBid = computed(() => bids.value.find((b) => b.fashionerId === me.value?.id));

const eligibility = computed(() => {
  if (!post.value || !me.value) return { eligible: true };
  return fashionerEligibility(me.value, post.value);
});

const budgetLabel = computed(() => {
  if (!post.value) return '';
  return post.value.budget.kind === 'open'
    ? 'Open — name your price'
    : formatBudgetRange(post.value.budget.amount, undefined);
});

function openBidSheet() {
  if (post.value?.budget.kind === 'fixed') {
    bidAmount.value = String(post.value.budget.amount ?? '');
  }
  bidDays.value = String(post.value?.desiredDeliveryDays ?? 14);
  bidMessage.value = '';
  showBidSheet.value = true;
}

async function placeBid() {
  if (!post.value || !me.value || submitting.value) return;
  const amount = Number(bidAmount.value);
  const days = Number(bidDays.value);
  if (!(amount > 0) || !(days > 0) || !bidMessage.value.trim()) return;
  submitting.value = true;
  try {
    const bid = await bidsApi.place({
      postId: post.value.id,
      fashionerId: me.value.id,
      fashionerName: me.value.name,
      fashionerRating: me.value.rating,
      fashionerProSubscriber: me.value.proSubscriber,
      fashionerAvatarSwatch: 'linear-gradient(135deg,#D4C4A8,#E8DCC8,#FAF0D8)',
      amount,
      estimatedDays: days,
      message: bidMessage.value.trim(),
    });
    bids.value = [...bids.value, bid];
    showBidSheet.value = false;
    track('bid-placed', { forRole: 'fashioner', key: `bid-${bid.id}` });
    ui.toast('Bid placed — the Sewee will be notified', 'success');
  } finally {
    submitting.value = false;
  }
}

void auth; // intentional — keeps store loaded for future user-context use
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="post">
    <section class="sticky top-0 z-50 bg-cream/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
      <BackButton fallback="/fashioner/sew-posts" />
      <h1 class="text-base font-bold text-ink-1">{{ post.fashionId }}</h1>
      <span class="w-9 h-9" />
    </section>

    <!-- Post -->
    <section class="px-5 py-4 border-b border-line">
      <header class="flex items-center gap-3 mb-3">
        <AppAvatar :name="post.seweeName" size="md" tone="warm" />
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold text-ink-1 truncate">{{ post.seweeName }}</div>
          <div class="text-[11px] text-ink-3">{{ formatTimeAgo(post.createdAt) }}</div>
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
        >{{ t }}</span>
      </div>
      <div v-if="post.bidGates" class="flex flex-wrap gap-1.5 mb-3">
        <span v-if="post.bidGates.minRating != null" class="text-[10px] font-bold bg-gold-light text-gold-dark px-2 py-1 rounded-md">
          {{ post.bidGates.minRating }}★+
        </span>
        <span v-if="post.bidGates.minReliability != null" class="text-[10px] font-bold bg-gold-light text-gold-dark px-2 py-1 rounded-md">
          {{ post.bidGates.minReliability }}+ reliable
        </span>
        <span v-if="post.bidGates.minCompletedJobs != null" class="text-[10px] font-bold bg-gold-light text-gold-dark px-2 py-1 rounded-md">
          {{ post.bidGates.minCompletedJobs }}+ jobs
        </span>
        <span v-if="post.bidGates.proOnly" class="text-[10px] font-bold bg-gold-light text-gold-dark px-2 py-1 rounded-md">
          PRO only
        </span>
        <span v-if="post.bidGates.specialismMatchRequired" class="text-[10px] font-bold bg-gold-light text-gold-dark px-2 py-1 rounded-md">
          Specialism match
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
          <dt class="text-ink-3 font-semibold">Current bids</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ bids.length }}</dd>
        </div>
      </dl>
    </section>

    <!-- My existing bid -->
    <section v-if="myBid" class="px-5 py-4 border-b border-line">
      <h2 class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">YOUR BID</h2>
      <div class="bg-gold-light border border-gold/30 rounded-card p-4">
        <div class="flex items-center justify-between mb-2">
          <span class="text-2xl font-extrabold font-display text-navy-1">{{ formatNaira(myBid.amount) }}</span>
          <span class="text-[10px] text-gold-dark font-semibold uppercase">
            {{ myBid.status }}
          </span>
        </div>
        <div class="text-[11px] text-ink-3 mb-2">in {{ myBid.estimatedDays }} days</div>
        <p class="text-[12px] text-ink-2 leading-relaxed">{{ myBid.message }}</p>
      </div>
    </section>

    <!-- Other bids preview -->
    <section v-if="bids.length > (myBid ? 1 : 0)" class="px-5 py-4">
      <h2 class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">
        OTHER BIDS ({{ bids.length - (myBid ? 1 : 0) }})
      </h2>
      <ul class="grid gap-2">
        <li
          v-for="b in bids.filter((x) => x.fashionerId !== me?.id)"
          :key="b.id"
          class="bg-white border border-line rounded-card p-3 flex items-center gap-3"
        >
          <div
            class="w-9 h-9 rounded-[12px] grid place-items-center font-extrabold text-xs text-navy-3"
            :style="{ background: b.fashionerAvatarSwatch }"
          >
            {{ b.fashionerName.split(' ').map((s) => s[0]).slice(0, 2).join('') }}
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-ink-1 truncate">{{ b.fashionerName }}</div>
            <div class="text-[10px] text-ink-3">★ {{ b.fashionerRating.toFixed(1) }} · {{ b.estimatedDays }}d</div>
          </div>
          <span class="text-sm font-extrabold font-display text-navy-1">{{ formatNaira(b.amount, { compact: true }) }}</span>
        </li>
      </ul>
    </section>

    <!-- Sticky CTA -->
    <div class="fixed left-0 right-0 bottom-[88px] z-40 px-5 pt-4 pb-3 bg-gradient-to-t from-cream via-cream/95 to-transparent">
      <div
        v-if="!myBid && !eligibility.eligible"
        class="rounded-card bg-coral-light border border-coral/30 px-4 py-3 mb-2 text-[12px] text-ink-1 leading-snug"
      >
        <div class="font-bold text-coral mb-0.5">You can't bid on this post.</div>
        <div>{{ eligibility.reason }}</div>
      </div>
      <AppButton
        v-if="!myBid"
        variant="primary"
        :disabled="!eligibility.eligible"
        @click="openBidSheet"
      >
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-white fill-none" stroke-width="2.5" stroke-linecap="round">
          <path d="M14 1L21 8M3 21L10 14M14 8L17 11" />
        </svg>
        Place a bid
      </AppButton>
      <AppButton v-else variant="ghost" @click="openBidSheet">Update bid</AppButton>
    </div>

    <!-- Bid composer sheet -->
    <AppBottomSheet
      v-model="showBidSheet"
      title="Place your bid"
      sub="Be specific — Sewees compare bids side-by-side"
    >
      <div class="grid gap-3">
        <AppInput
          v-model="bidAmount"
          type="text"
          inputmode="numeric"
          label="Your price (NGN)"
          placeholder="40000"
        />
        <AppInput
          v-model="bidDays"
          type="text"
          inputmode="numeric"
          label="Delivery in (days)"
          placeholder="14"
        />
        <label class="block">
          <span class="block text-xs font-bold text-ink-2 mb-1.5">Message to the Sewee</span>
          <textarea
            v-model="bidMessage"
            rows="3"
            placeholder="e.g. I specialise in this style. Can include 2 fittings."
            class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
          />
        </label>
      </div>
      <AppButton
        variant="primary"
        class="mt-4"
        :loading="submitting"
        :disabled="!bidAmount || !bidDays || !bidMessage.trim()"
        @click="placeBid"
      >
        {{ myBid ? 'Update bid' : 'Submit bid' }}
      </AppButton>
    </AppBottomSheet>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Post not found.</main>
</template>
