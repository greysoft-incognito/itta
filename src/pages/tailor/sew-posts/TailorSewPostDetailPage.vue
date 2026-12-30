<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import { sewPostsApi } from '@/services/api/sew-posts';
import { bidsApi } from '@/services/api/bids';
import { tailorsApi } from '@/services/api/tailors';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { tailorEligibility } from '@/utils/discovery';
import { isTierMet } from '@/services/api/kyc';
import KycGateModal from '@/components/domain/KycGateModal.vue';
import DemoVisualPlaceholder from '@/components/domain/DemoVisualPlaceholder.vue';
import { formatBudgetRange, formatNaira, formatTimeAgo } from '@/utils/format';
import { buildDemoVisuals, parseDemoCount, stripDemoTags } from '@/utils/demo-visuals';
import type { Bid, PostVisual } from '@/types/domain';

function resolveDest(v: PostVisual): string {
  // Tagged-style tap-throughs, same routing the client detail page uses.
  if (v.kind === 'fabric' && v.fashionId) return `/marketplace?tag=${v.fashionId}`;
  if (v.kind === 'design' && v.fashionId) return `/search?q=${v.fashionId}`;
  return '#';
}

const route = useRoute();
const auth = useAuthStore();
const ui = useUiStore();
const { track } = useGamificationTracker();

const postId = route.params.id as string;

// Detail: starts null, throws on 404, `error` keeps post null so the
// template's "Post not found" v-else branch renders.
const {
  data: post,
  loading,
  error,
  send: reloadPost,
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

// The tailor's live bid if any, else their latest one. A withdrawn bid comes
// back `declined` and frees them to bid again.
const myBids = computed(() => bids.value.filter((b) => b.providerId === me.value?.id));
const myBid = computed(
  () => myBids.value.find((b) => b.status !== 'declined') ?? myBids.value[myBids.value.length - 1],
);
const canBid = computed(() => !myBid.value || myBid.value.status === 'declined');
const canWithdrawBid = computed(
  () => myBid.value?.status === 'pending' || myBid.value?.status === 'shortlisted',
);

const { loading: withdrawingBid, send: doWithdrawBid } = useRequest(
  (bidId: string) => bidsApi.withdraw(bidId),
  { immediate: false },
);

async function withdrawBid() {
  if (!myBid.value || withdrawingBid.value) return;
  if (!window.confirm('Withdraw your bid? You can place a new one while the post is open.')) {
    return;
  }
  try {
    await doWithdrawBid(myBid.value.id);
    ui.toast('Bid withdrawn', 'success');
    await reloadBids();
  } catch (err) {
    toastUserError(ui, err, 'Could not withdraw the bid');
  }
}
const otherBids = computed(() => bids.value.filter((b) => b.providerId !== me.value?.id));

// Server visuals ∪ demo placeholders from the post's `__demo:N` tag, same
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
    ? 'Your call'
    : formatBudgetRange(post.value.budget.amount, undefined);
});

// Requirement chips from the client's bid gates, informational, neutral.
const gateChips = computed<string[]>(() => {
  const g = post.value?.bidGates;
  if (!g) return [];
  const chips: string[] = [];
  if (g.minRating != null) chips.push(`${g.minRating}★+ rating`);
  if (g.minReliability != null) chips.push(`${g.minReliability}+ reliability`);
  if (g.minCompletedJobs != null) chips.push(`${g.minCompletedJobs}+ jobs done`);
  if (g.proOnly) chips.push('Premium tailors only');
  if (g.specialismMatchRequired) chips.push('Specialisation match');
  return chips;
});

const BID_STATUS_CHIP: Record<Bid['status'], { label: string; cls: string }> = {
  pending: { label: 'Awaiting client', cls: 'tui-chip-warn' },
  shortlisted: { label: 'Shortlisted', cls: 'tui-chip-accent' },
  accepted: { label: 'Accepted', cls: 'tui-chip-ok' },
  declined: { label: 'Declined', cls: 'tui-chip-err' },
};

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

/**
 * A bid is only submittable with a POSITIVE amount and duration. `!bidAmount`
 * alone isn't enough: "0" is a non-empty string, so it left the button
 * enabled and then hit a silent `return` inside placeBid.
 */
const bidAmountValue = computed(() => Number(bidAmount.value));
const bidDaysValue = computed(() => Number(bidDays.value));
const canSubmitBid = computed(
  () =>
    bidAmountValue.value > 0 &&
    bidDaysValue.value > 0 &&
    bidMessage.value.trim().length > 0 &&
    !submitting.value,
);

async function placeBid() {
  if (!post.value || !me.value || submitting.value) return;
  const amount = bidAmountValue.value;
  const days = bidDaysValue.value;
  // Reachable if the guard above is ever loosened; say why rather than
  // returning into silence.
  if (!(amount > 0) || !(days > 0) || !bidMessage.value.trim()) {
    ui.toast('Enter an amount, a delivery time and a message first.', 'error');
    return;
  }
  try {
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
  } catch (err) {
    // Without this the whole success path was skipped and the rejection
    // escaped to the console-only global handler: the sheet just sat there.
    // The likeliest real failure is a 409 because the post closed or was
    // awarded while they were typing — a business message the standard
    // passes through — so the sheet STAYS OPEN with their input intact and
    // the bid list refreshes so it stops showing a post they can still bid on.
    toastUserError(ui, err, 'Could not place your bid. Please try again.', 'tailor:bid');
    await reloadBids().catch(() => {});
  }
}

void auth; // intentional, keeps store loaded for future user-context use

usePageRefresh(() => Promise.all([reloadPost(), reloadBids()]));
</script>

<template>
  <!-- ═══ Loading, geometry-matched skeleton ═══ -->
  <template v-if="loading && !post">
    <TailorTopBar title="" to="/tailor/sew-posts" />
    <div class="tui-skeleton aspect-[4/5] w-full !rounded-none" />
    <div class="px-5 py-5">
      <div class="flex items-center gap-3">
        <div class="tui-skeleton w-11 h-11 rounded-full" />
        <div class="flex-1 space-y-2">
          <div class="tui-skeleton h-3 w-1/3" />
          <div class="tui-skeleton h-3 w-1/4" />
        </div>
      </div>
      <div class="tui-skeleton h-3 w-full mt-5" />
      <div class="tui-skeleton h-3 w-full mt-2" />
      <div class="tui-skeleton h-3 w-2/3 mt-2" />
      <div class="tui-skeleton h-20 w-full mt-5 rounded-2xl" />
    </div>
  </template>

  <template v-else-if="post">
    <TailorTopBar :title="String(post.fashionId)" to="/tailor/sew-posts">
      <template #actions>
        <span
          :class="[
            'tui-chip tabular-nums',
            post.budget.kind === 'open' ? 'tui-chip-accent' : 'tui-chip-neutral',
          ]"
        >
          {{
            post.budget.kind === 'open'
              ? 'Open bid'
              : formatNaira(post.budget.amount ?? 0, { compact: true })
          }}
        </span>
      </template>
    </TailorTopBar>

    <!-- ═══ Visuals, full-bleed 4:5 snap carousel, tui letterbox ═══ -->
    <section v-if="visuals.length" class="bg-tui-panel">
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
              class="absolute inset-x-0 bottom-0 px-4 py-3 text-white bg-gradient-to-b from-transparent to-tui-ink/90 pointer-events-none"
            >
              <div class="tui-eyebrow !text-white/60">Tagged · {{ v.kind }}</div>
              <div class="text-sm leading-5 font-semibold truncate">{{ v.label }}</div>
              <div v-if="v.fashionId" class="text-xs leading-4 text-white/70 truncate tabular-nums">
                {{ v.fashionId }}
              </div>
            </div>
          </component>
        </div>
        <div
          v-if="visuals.length > 1"
          class="absolute bottom-3 left-3 z-10 bg-white/70 backdrop-blur-md rounded-full px-3 py-1 text-xs leading-4 font-semibold text-tui-ink tabular-nums"
        >
          {{ carouselIndex + 1 }} / {{ visuals.length }}
        </div>
      </div>
    </section>

    <!-- ═══ The ask ═══ -->
    <section class="px-5 pt-5">
      <header class="flex items-center gap-3">
        <AppAvatar
          :src="post.clientAvatarUrl"
          :name="post.clientName"
          size="md"
          shape="circle"
          tone="tui"
        />
        <div class="min-w-0 flex-1">
          <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
            {{ post.clientName }}
          </div>
          <div class="tui-cap truncate">
            {{ formatTimeAgo(post.createdAt)
            }}<template v-if="post.location"> · {{ post.location }}</template>
          </div>
        </div>
      </header>

      <p class="tui-body-lg mt-4" style="color: var(--tui-ink)">{{ post.body }}</p>

      <div v-if="stripDemoTags(post.tags).length" class="flex flex-wrap gap-2 mt-4">
        <span v-for="t in stripDemoTags(post.tags)" :key="t" class="tui-chip tui-chip-neutral">
          {{ t }}
        </span>
      </div>
    </section>

    <!-- ═══ The terms, budget + timeline panel, meta caption ═══ -->
    <section class="px-5 mt-6">
      <div class="tui-panel-card grid grid-cols-2 divide-x divide-tui-line !p-0">
        <div class="p-4">
          <div class="tui-eyebrow">Budget</div>
          <div class="tui-h2 tabular-nums mt-1">{{ budgetLabel }}</div>
        </div>
        <div class="p-4">
          <div class="tui-eyebrow">Timeline</div>
          <div class="tui-h2 tabular-nums mt-1">
            {{ post.desiredDeliveryDays ? `${post.desiredDeliveryDays} days` : '-' }}
          </div>
        </div>
      </div>
      <div class="tui-cap mt-3 tabular-nums">
        {{ bids.length }} bid{{ bids.length === 1 ? '' : 's' }} so far
      </div>
    </section>

    <!-- ═══ Client's requirements to bid ═══ -->
    <section v-if="gateChips.length" class="px-5 mt-6">
      <h2 class="tui-eyebrow">Client requires</h2>
      <div class="flex flex-wrap gap-2 mt-2">
        <span v-for="c in gateChips" :key="c" class="tui-chip tui-chip-neutral">
          <TIcon name="check" :size="12" />
          {{ c }}
        </span>
      </div>
    </section>

    <!-- ═══ Your bid ═══ -->
    <section v-if="myBid" class="px-5 mt-6">
      <div class="tui-panel-card">
        <div class="flex items-center justify-between">
          <span class="tui-eyebrow">Your bid</span>
          <span :class="['tui-chip', BID_STATUS_CHIP[myBid.status].cls]">
            {{ BID_STATUS_CHIP[myBid.status].label }}
          </span>
        </div>
        <div class="flex items-baseline gap-2 mt-2">
          <span class="tui-h1 tabular-nums">{{ formatNaira(myBid.amount) }}</span>
          <span class="tui-cap tabular-nums">in {{ myBid.estimatedDays }} days</span>
        </div>
        <p class="tui-body mt-2">{{ myBid.message }}</p>
      </div>
    </section>

    <!-- ═══ Competition ═══ -->
    <section v-if="otherBids.length" class="mt-8 pb-6">
      <div class="flex items-baseline justify-between px-5 pb-3">
        <h2 class="tui-h2">
          Other bids
          <span class="tui-chip tui-chip-neutral ml-1 tabular-nums">{{ otherBids.length }}</span>
        </h2>
      </div>
      <ul>
        <li
          v-for="b in otherBids"
          :key="b.id"
          class="px-5 py-3 border-b border-tui-line flex items-center gap-3"
        >
          <div
            class="w-9 h-9 rounded-full grid place-items-center font-semibold text-xs text-tui-ink/70 shrink-0"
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
            <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
              {{ b.providerName }}
            </div>
            <div class="tui-cap tabular-nums">
              ★ {{ b.providerRating.toFixed(1) }} · {{ b.estimatedDays }}d
            </div>
          </div>
          <span class="text-sm leading-5 font-bold text-tui-ink tabular-nums">{{
            formatNaira(b.amount, { compact: true })
          }}</span>
        </li>
      </ul>
    </section>
    <div v-else class="pb-6" />

    <!-- ═══ Ineligibility notice ═══ -->
    <section v-if="canBid && !eligibility.eligible" class="px-5 pb-6">
      <div class="rounded-2xl bg-tui-err/5 p-4 flex gap-3">
        <TIcon name="shield" :size="18" class="text-tui-err shrink-0 mt-0.5" />
        <div class="min-w-0">
          <div class="text-sm leading-5 font-semibold text-tui-err">
            You can’t bid on this post.
          </div>
          <p class="tui-body mt-1">{{ eligibility.reason }}</p>
        </div>
      </div>
    </section>

    <!-- ═══ Pinned bid bar ═══ -->
    <div v-if="canBid || canWithdrawBid" class="tui-action-bar">
      <button
        v-if="canBid"
        type="button"
        class="tui-btn tui-btn-primary tui-btn-lg w-full"
        :disabled="!eligibility.eligible"
        @click="openBidSheet"
      >
        {{ myBid ? 'Place a new bid' : 'Place a bid' }}
      </button>
      <button
        v-else-if="canWithdrawBid"
        type="button"
        class="tui-btn tui-btn-secondary tui-btn-lg w-full"
        :disabled="withdrawingBid"
        @click="withdrawBid"
      >
        Withdraw bid
      </button>
    </div>

    <!-- ═══ Bid composer sheet ═══ -->
    <TailorSheet
      v-model="showBidSheet"
      title="Place your bid"
      sub="Be specific, clients compare bids side-by-side"
    >
      <div class="grid grid-cols-2 gap-3">
        <label class="block">
          <span class="block text-xs leading-4 font-medium text-tui-body mb-2">
            Your price (NGN)
          </span>
          <span class="tui-input">
            <input v-model="bidAmount" type="text" inputmode="numeric" placeholder="40000" />
          </span>
        </label>
        <label class="block">
          <span class="block text-xs leading-4 font-medium text-tui-body mb-2">
            Delivery (days)
          </span>
          <span class="tui-input">
            <input v-model="bidDays" type="text" inputmode="numeric" placeholder="14" />
          </span>
        </label>
      </div>
      <label class="block mt-4">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">
          Message to the client
        </span>
        <textarea
          v-model="bidMessage"
          rows="3"
          placeholder="e.g. I specialise in this style. Can include 2 fittings."
          class="tui-textarea"
        />
      </label>
      <button
        type="button"
        class="tui-btn tui-btn-primary tui-btn-lg w-full mt-6"
        :disabled="!canSubmitBid"
        @click="placeBid"
      >
        <span v-if="submitting" class="tui-spin" />
        <template v-else>Submit bid</template>
      </button>
    </TailorSheet>

    <KycGateModal v-model="showKycGate" tone="tui" :required="1" action="place a bid" />
  </template>

  <!-- ═══ Not found ═══ -->
  <template v-else>
    <TailorTopBar title="Post" to="/tailor/sew-posts" />
    <div class="flex flex-col items-center text-center px-5 py-16">
      <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon name="megaphone" :size="28" />
      </div>
      <h2 class="tui-h2 mt-4">Post not found</h2>
      <p class="tui-body mt-1 max-w-[280px]">
        The client may have taken this post down, or the link is old.
      </p>
      <RouterLink to="/tailor/sew-posts" class="tui-btn tui-btn-secondary tui-btn-md mt-4">
        Browse posts
      </RouterLink>
    </div>
  </template>
</template>
