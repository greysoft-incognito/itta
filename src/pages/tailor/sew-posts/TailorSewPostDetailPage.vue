<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import SewPostDetailSkeleton from '@/components/skeletons/SewPostDetailSkeleton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { sewPostsApi } from '@/services/api/sew-posts';
import { bidsApi } from '@/services/api/bids';
import { tailorsApi } from '@/services/api/tailors';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { tailorEligibility } from '@/utils/discovery';
import { isTierMet } from '@/services/api/kyc';
import KycGateModal from '@/components/domain/KycGateModal.vue';
import DemoVisualPlaceholder from '@/components/domain/DemoVisualPlaceholder.vue';
import { formatBudgetRange, formatNaira, formatTimeAgo } from '@/utils/format';
import { buildDemoVisuals, parseDemoCount, stripDemoTags } from '@/utils/demo-visuals';
import type { Bid, PostVisual } from '@/types/domain';

function resolveDest(v: PostVisual): string {
  // Tagged-style tap-throughs — same routing the client detail page uses.
  if (v.kind === 'fabric' && v.fashionId) return `/marketplace?tag=${v.fashionId}`;
  if (v.kind === 'design' && v.fashionId) return `/search?q=${v.fashionId}`;
  return '#';
}

const route = useRoute();
const auth = useAuthStore();
const ui = useUiStore();
const { track } = useGamificationTracker();

const postId = route.params.id as string;

// Detail: starts null, throws on 404 — `error` keeps post null so the
// template's "Post not found" v-else branch renders.
const {
  data: post,
  loading,
  error,
} = useRequest(() => sewPostsApi.detail(postId), {
  immediate: true,
});

// Bids list keyed by the post id (== route id). initialData [] for the count/filter template usage.
const { data: bids, send: reloadBids } = useRequest(() => bidsApi.listForPost(postId), {
  immediate: true,
  initialData: [] as Bid[],
});

// The signed-in tailor's own profile (resolves by profile id). Needed to gate
// bidding/eligibility; the backend derives the bid's tailor from the session.
const { data: me } = useRequest(() => tailorsApi.detail(auth.activeAccountId ?? ''), {
  immediate: !!auth.activeAccountId,
});

void error; // 404 leaves `post` null → template shows "Post not found."

const showBidSheet = ref(false);
const showKycGate = ref(false);
const bidAmount = ref('');
const bidDays = ref('');
const bidMessage = ref('');

const { loading: submitting, send: doPlaceBid } = useRequest(
  (input: import('@/services/api/bids').PlaceBidInput) => bidsApi.place(input),
  { immediate: false },
);

const myBid = computed(() => bids.value.find((b) => b.providerId === me.value?.id));

// Server visuals ∪ demo placeholders from the post's `__demo:N` tag — same
// merge the client detail page does, so both roles see identical media.
const visuals = computed(() => [
  ...(post.value?.visuals ?? []),
  ...buildDemoVisuals(parseDemoCount(post.value?.tags)),
]);

// Reading progress for the "i / n" indicator pill; native scroll-snap, so
// this just rounds scroll-position to slide width.
const carouselScroller = ref<HTMLDivElement | null>(null);
const carouselIndex = ref(0);
function onCarouselScroll() {
  const el = carouselScroller.value;
  if (!el) return;
  const w = el.clientWidth;
  if (!w) return;
  carouselIndex.value = Math.round(el.scrollLeft / w);
}

const eligibility = computed(() => {
  if (!post.value || !me.value) return { eligible: true };
  return tailorEligibility(me.value, post.value);
});

const budgetLabel = computed(() => {
  if (!post.value) return '';
  return post.value.budget.kind === 'open'
    ? 'Open, name your price'
    : formatBudgetRange(post.value.budget.amount, undefined);
});

function openBidSheet() {
  if (!isTierMet(auth.kyc, 1)) {
    showKycGate.value = true;
    return;
  }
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
  const bid = await doPlaceBid({
    postId: post.value.id,
    providerId: me.value.id,
    providerName: me.value.name,
    providerRating: me.value.rating,
    providerProSubscriber: me.value.proSubscriber,
    providerAvatarSwatch: 'linear-gradient(135deg,#D4C4A8,#E8DCC8,#FAF0D8)',
    amount,
    estimatedDays: days,
    message: bidMessage.value.trim(),
  });
  await reloadBids();
  showBidSheet.value = false;
  track('bid-placed', { forRole: 'tailor', key: `bid-${bid.id}` });
  ui.toast('Bid placed, the Client will be notified', 'success');
}

void auth; // intentional, keeps store loaded for future user-context use
</script>

<template>
  <SewPostDetailSkeleton v-if="loading" />

  <template v-else-if="post">
    <TopBar :title="post.fashionId" back-fallback="/tailor/sew-posts" />

    <!-- Visuals lead, same full-bleed 4:5 snap carousel as the client
         detail page: object-contain over a warm letterbox, tagged-style
         label gradient, "i / n" indicator pill. -->
    <section v-if="visuals.length" class="bg-warm">
      <div class="relative aspect-[4/5] overflow-hidden">
        <div
          ref="carouselScroller"
          class="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
          @scroll.passive="onCarouselScroll"
        >
          <component
            :is="v.kind !== 'upload' && v.fashionId ? 'RouterLink' : 'div'"
            v-for="(v, i) in visuals"
            :key="`${v.kind}-${i}`"
            :to="v.kind !== 'upload' && v.fashionId ? resolveDest(v) : undefined"
            class="relative shrink-0 w-full h-full snap-start snap-always grid place-items-center"
          >
            <DemoVisualPlaceholder v-if="v.isDemo" />
            <img
              v-else-if="v.src"
              :src="v.src"
              :alt="v.label ?? 'Sew request visual'"
              loading="lazy"
              class="max-w-full max-h-full w-auto h-auto object-contain"
            />
            <div
              v-if="v.kind !== 'upload'"
              class="absolute inset-x-0 bottom-0 px-4 py-3 text-white bg-gradient-to-b from-transparent to-navy-1/90 pointer-events-none"
            >
              <div class="text-[9px] font-bold tracking-wider uppercase text-gold">
                Tagged · {{ v.kind }}
              </div>
              <div class="text-[12px] font-bold truncate">{{ v.label }}</div>
              <div v-if="v.fashionId" class="text-[10px] text-white/70 truncate">
                {{ v.fashionId }}
              </div>
            </div>
          </component>
        </div>
        <div
          v-if="visuals.length > 1"
          class="absolute bottom-3 left-3 z-10 bg-white/40 backdrop-blur-md rounded-full px-3 py-1 text-[11px] font-bold text-navy-1 tabular-nums"
        >
          {{ carouselIndex + 1 }} / {{ visuals.length }}
        </div>
      </div>
    </section>

    <!-- Post -->
    <section class="px-5 py-4 border-b border-line bg-white">
      <header class="flex items-center gap-3 mb-3">
        <AppAvatar
          :id="post.clientId"
          :src="post.clientAvatarUrl"
          :name="post.clientName"
          size="md"
          tone="warm"
        />
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold text-ink-1 truncate">{{ post.clientName }}</div>
          <div class="text-[11px] text-ink-3">{{ formatTimeAgo(post.createdAt) }}</div>
        </div>
        <span
          :class="[
            'text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider uppercase',
            post.budget.kind === 'open'
              ? 'bg-teal-light text-teal'
              : 'bg-gold-light text-gold-dark',
          ]"
        >
          {{
            post.budget.kind === 'open'
              ? 'OPEN BID'
              : formatNaira(post.budget.amount ?? 0, { compact: true })
          }}
        </span>
      </header>
      <p class="text-[15px] text-ink-1 leading-relaxed mb-3">{{ post.body }}</p>
      <div class="flex flex-wrap gap-1.5 mb-3">
        <span
          v-for="t in stripDemoTags(post.tags)"
          :key="t"
          class="text-[10px] font-semibold bg-warm text-ink-2 px-2.5 py-1 rounded-md"
          >{{ t }}</span
        >
      </div>
      <div v-if="post.bidGates" class="flex flex-wrap gap-1.5 mb-3">
        <span
          v-if="post.bidGates.minRating != null"
          class="text-[10px] font-bold bg-gold-light text-gold-dark px-2.5 py-1 rounded-md"
        >
          {{ post.bidGates.minRating }}★+
        </span>
        <span
          v-if="post.bidGates.minReliability != null"
          class="text-[10px] font-bold bg-gold-light text-gold-dark px-2.5 py-1 rounded-md"
        >
          {{ post.bidGates.minReliability }}+ reliable
        </span>
        <span
          v-if="post.bidGates.minCompletedJobs != null"
          class="text-[10px] font-bold bg-gold-light text-gold-dark px-2.5 py-1 rounded-md"
        >
          {{ post.bidGates.minCompletedJobs }}+ jobs
        </span>
        <span
          v-if="post.bidGates.proOnly"
          class="text-[10px] font-bold bg-gold-light text-gold-dark px-2.5 py-1 rounded-md"
        >
          PRO only
        </span>
        <span
          v-if="post.bidGates.specialismMatchRequired"
          class="text-[10px] font-bold bg-gold-light text-gold-dark px-2.5 py-1 rounded-md"
        >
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

    <!-- My existing bid, flat gold-tinted strip -->
    <section v-if="myBid" class="px-5 py-4 bg-gold-light/60 border-y border-gold/25">
      <h2 class="text-[10px] font-bold text-gold-dark tracking-wider mb-2">YOUR BID</h2>
      <div class="flex items-center justify-between mb-2">
        <span class="text-2xl font-bold font-display text-navy-1">{{
          formatNaira(myBid.amount)
        }}</span>
        <span class="text-[10px] text-gold-dark font-semibold uppercase">
          {{ myBid.status }}
        </span>
      </div>
      <div class="text-[11px] text-ink-3 mb-2">in {{ myBid.estimatedDays }} days</div>
      <p class="text-[12px] text-ink-2 leading-relaxed">{{ myBid.message }}</p>
    </section>

    <!-- Other bids preview, flat rows -->
    <section v-if="bids.length > (myBid ? 1 : 0)" class="pt-4">
      <h2 class="px-5 text-[10px] font-bold text-ink-3 tracking-wider mb-2">
        OTHER BIDS ({{ bids.length - (myBid ? 1 : 0) }})
      </h2>
      <ul>
        <li
          v-for="b in bids.filter((x) => x.providerId !== me?.id)"
          :key="b.id"
          class="bg-white border-b border-line/50 px-5 py-3 flex items-center gap-3"
        >
          <div
            class="w-9 h-9 rounded-[12px] grid place-items-center font-bold text-xs text-navy-3"
            :style="{ background: b.providerAvatarSwatch }"
          >
            {{
              b.providerName
                .split(' ')
                .map((s) => s[0])
                .slice(0, 2)
                .join('')
            }}
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-ink-1 truncate">{{ b.providerName }}</div>
            <div class="text-[10px] text-ink-3">
              ★ {{ b.providerRating.toFixed(1) }} · {{ b.estimatedDays }}d
            </div>
          </div>
          <span class="text-sm font-bold font-display text-navy-1">{{
            formatNaira(b.amount, { compact: true })
          }}</span>
        </li>
      </ul>
    </section>

    <!-- Ineligibility notice, full-bleed coral strip -->
    <section
      v-if="!myBid && !eligibility.eligible"
      class="px-5 py-3 bg-coral-light border-y border-coral/25 text-[12px] text-ink-1 leading-snug"
    >
      <div class="font-bold text-coral mb-0.5">You can't bid on this post.</div>
      <div>{{ eligibility.reason }}</div>
    </section>

    <BottomActionBar
      v-if="!myBid"
      label="Place a bid"
      variant="primary"
      :disabled="!eligibility.eligible"
      @click="openBidSheet"
    />
    <BottomActionBar v-else label="Update bid" variant="ghost" @click="openBidSheet" />

    <!-- Bid composer sheet -->
    <AppBottomSheet
      v-model="showBidSheet"
      title="Place your bid"
      sub="Be specific, Clients compare bids side-by-side"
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
          <span class="block text-xs font-bold text-ink-2 mb-1.5">Message to the Client</span>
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

    <KycGateModal v-model="showKycGate" :required="1" action="place a bid" />
  </template>

  <NotFoundState
    v-else
    icon="posts"
    title="Post not found"
    body="The Client may have taken this post down, or the link is old."
    :primary="{ label: 'Browse posts', to: '/tailor/sew-posts' }"
  />
</template>
