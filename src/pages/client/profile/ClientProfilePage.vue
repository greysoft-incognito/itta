<script setup lang="ts">
// Client profile as a stat-first dashboard. Surfaces live activity (orders, wishlist,
// sew posts, measurements, rewards, recent activity) and links out to deep surfaces.
// Editable profile fields + sign-out live under /settings/profile and /settings.
defineOptions({ name: 'ClientProfilePage' });
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';
import ActivityRow from '@/components/domain/ActivityRow.vue';
import AccountSwitcher from '@/components/domain/AccountSwitcher.vue';
import VerifiedBadge from '@/components/domain/VerifiedBadge.vue';
import TierBadge from '@/components/gamification/TierBadge.vue';
import CoinChip from '@/components/gamification/CoinChip.vue';
import DesignCard from '@/components/domain/DesignCard.vue';
import DesignCardSkeleton from '@/components/skeletons/DesignCardSkeleton.vue';
import IconHeart from '@/components/icons/IconHeart.vue';
import Icon from '@/components/icons/Icon.vue';
import IconMessage from '@/components/icons/IconMessage.vue';
import IconRuler from '@/components/icons/IconRuler.vue';
import { ordersApi } from '@/services/api/orders';
import { sewPostsApi } from '@/services/api/sew-posts';
import { activityApi } from '@/services/api/activity';
import { bidsApi } from '@/services/api/bids';
import { designsApi } from '@/services/api/designs';
import { useRequest } from '@/services/alova';
import { useAuthStore } from '@/stores/auth';
import { useWishlistStore } from '@/stores/wishlist';
import { useRentalsStore } from '@/stores/rentals';
import { useMeasurementsStore } from '@/stores/measurements';
import { useGamificationStore } from '@/stores/gamification';
import { useCountUp } from '@/composables/useCountUp';
import { completionPercent } from '@/data/measurements-mock';
import type { ActivityEvent, Client, Order, SewPost } from '@/types/domain';

const auth = useAuthStore();
const wishlist = useWishlistStore();
const measurements = useMeasurementsStore();
const game = useGamificationStore();
const rentalsStore = useRentalsStore();

const myOrders = ref<Order[]>([]);
const myPosts = ref<SewPost[]>([]);
const recentActivity = ref<ActivityEvent[]>([]);

onMounted(async () => {
  await measurements.load();
  const [allOrders, posts, activity] = await Promise.all([
    ordersApi.list(),
    auth.user
      ? sewPostsApi.listByClient(auth.user.id, { perPage: 12 })
      : Promise.resolve({ data: [] as SewPost[] }),
    activityApi.list({ perPage: 3 }),
  ]);
  myOrders.value = allOrders.data;
  myPosts.value = posts.data;
  recentActivity.value = activity.data;
});

const { data: shortlistedBids } = useRequest(() => bidsApi.shortlistedForClient(), {
  immediate: true,
  initialData: [],
});

// Trending designs feed the "Recommended for you" grid at the bottom of the
// dashboard — mirrors AliExpress's "More to love" tail. Fall back to a
// general designs list if trending is empty (cold-start / fresh accounts),
// so the section is rarely blank.
const { data: trendingRes, loading: loadingTrending } = useRequest(
  () => designsApi.trending(),
  { immediate: true },
);
const { data: fallbackRes } = useRequest(() => designsApi.list({ perPage: 12 }), {
  immediate: true,
});
const recommended = computed(() => {
  const base =
    trendingRes.value && trendingRes.value.length > 0
      ? trendingRes.value
      : fallbackRes.value?.data ?? [];
  return base.map((d) => ({ ...d, bookmarked: wishlist.hasDesign(d.id) }));
});
const loadingRecommended = computed(() => loadingTrending.value && !recommended.value.length);

const shortlistedCount = computed(() => shortlistedBids.value.length);
const defaultProfile = computed(() => measurements.defaultProfile);
const measurementPct = computed(() =>
  defaultProfile.value ? completionPercent(defaultProfile.value) : 0,
);
const followerCount = computed(() => auth.user?.followerCount ?? 0);
const followingCount = computed(() => wishlist.followingCount);

// Per-stage order counters for the AliExpress-style status strip. All taps
// route to /client/orders; the orders page filters by status internally.
// Sew orders (Order type) don't have an awaiting-payment status — payment
// happens up-front via Paystack at request time — so the strip starts at
// "In progress". Marketplace purchases (separate /purchases surface) carry
// the awaiting-payment flow.
const inProgressCount = computed(() => myOrders.value.filter((o) => o.status === 'active').length);
const toReviewCount = computed(
  () => myOrders.value.filter((o) => o.status === 'completed' && !o.reviewed).length,
);
const disputedCount = computed(() => myOrders.value.filter((o) => o.status === 'disputed').length);
const completedCount = computed(() => myOrders.value.filter((o) => o.status === 'completed').length);

// Gating banners. Both check the active account's state — KYC is per-profile,
// plusSubscriber lives on the Client shape. Skip rendering when the answer
// to the nudge has already happened.
const needsKycNudge = computed(() => (auth.kyc?.tier ?? 0) === 0);
const needsPlusUpsell = computed(() => !(auth.user as Client | null)?.plusSubscriber);

// Animated counters for the rewards card mini-stats. Each tween smoothly
// ticks the displayed number whenever the underlying value changes (claim a
// quest → coins counter ticks up; new day open → streak counter ticks up).
const coinsDisplay = useCountUp(() => game.coins ?? 0, 700);
const streakDisplay = useCountUp(() => game.profile?.streak.current ?? 0, 500);
const claimableDisplay = useCountUp(() => game.claimableCount ?? 0, 400);
</script>

<template>
  <HeroShell :back-fallback="auth.dashboardPath()">
    <template #action="{ dark }">
      <RouterLink
        to="/settings"
        class="w-9 h-9 grid place-items-center transition-colors"
        aria-label="Settings"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 fill-none transition-colors"
          :class="dark ? 'stroke-navy-1' : 'stroke-white'"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="12" cy="12" r="3" />
          <path
            d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"
          />
        </svg>
      </RouterLink>
    </template>

    <div v-if="auth.user" class="flex items-center gap-3.5">
      <AppAvatar
        :id="auth.user.id"
        :src="auth.user.avatarUrl"
        :name="auth.user.name"
        size="lg"
        tone="gold"
      />
      <div class="min-w-0 flex-1">
        <div class="font-display text-xl flex items-center gap-1.5">
          <span class="truncate">{{ auth.user.name }}</span>
          <VerifiedBadge :kyc="auth.kyc" :size="18" />
          <AccountSwitcher tone="light" :size="14" />
        </div>
        <div class="text-[11px] text-white/55 flex items-center gap-1.5 mt-0.5">
          <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-gold fill-none" stroke-width="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {{ auth.user.location ?? 'Nigeria' }}
        </div>
        <div
          v-if="auth.user.fashionId"
          class="text-[10px] text-gold/80 font-bold tracking-wider mt-1"
        >
          {{ auth.user.fashionId }}
        </div>
      </div>
      <TierBadge v-if="game.tierDef" :tier="game.tierDef" size="md" />
    </div>

    <!-- Followers / Following / Posts strip -->
    <div class="mt-4 grid grid-cols-3 bg-white/[0.06] border border-white/10 rounded-xl p-3">
      <div class="text-center">
        <div class="text-base font-bold font-display">{{ followerCount }}</div>
        <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">FOLLOWERS</div>
      </div>
      <div class="text-center border-l border-white/10">
        <div class="text-base font-bold font-display">{{ followingCount }}</div>
        <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">FOLLOWING</div>
      </div>
      <div class="text-center border-l border-white/10">
        <div class="text-base font-bold font-display">{{ myPosts.length }}</div>
        <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">POSTS</div>
      </div>
    </div>
  </HeroShell>

  <!-- My orders — AliExpress-style stage strip. Each tile routes to the
       orders page; users can scan workflow state at a glance and tap into
       the right bucket. Counts only show when there's a non-zero value. -->
  <section class="px-5 pt-5 pb-1 bg-white">
    <div class="flex items-center justify-between mb-2.5">
      <h2 class="text-sm font-bold text-ink-1">My orders</h2>
      <RouterLink to="/client/orders" class="text-[11px] font-bold text-ink-3 hover:text-gold-dark">
        View all ›
      </RouterLink>
    </div>
    <div class="grid grid-cols-4 gap-1">
      <RouterLink to="/client/orders" class="order-status">
        <span class="order-status-icon">
          <svg viewBox="0 0 24 24" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 stroke-current fill-none">
            <path d="M1 3h15v13H1z" />
            <path d="M16 8h4l3 3v5h-7" />
            <circle cx="6" cy="20" r="2" />
            <circle cx="19" cy="20" r="2" />
          </svg>
          <span v-if="inProgressCount" class="order-status-badge">{{ inProgressCount }}</span>
        </span>
        <span class="order-status-label">In progress</span>
      </RouterLink>
      <RouterLink to="/client/orders" class="order-status">
        <span class="order-status-icon">
          <svg viewBox="0 0 24 24" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 stroke-current fill-none">
            <path d="M21 11.5a8.5 8.5 0 11-4-7.2" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <span v-if="completedCount" class="order-status-badge bg-teal">{{ completedCount }}</span>
        </span>
        <span class="order-status-label">Delivered</span>
      </RouterLink>
      <RouterLink to="/client/orders" class="order-status">
        <span class="order-status-icon">
          <svg viewBox="0 0 24 24" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 stroke-current fill-none">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
          <span v-if="toReviewCount" class="order-status-badge bg-gold-dark text-navy-1">{{ toReviewCount }}</span>
        </span>
        <span class="order-status-label">To review</span>
      </RouterLink>
      <RouterLink to="/client/orders" class="order-status">
        <span class="order-status-icon">
          <svg viewBox="0 0 24 24" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 stroke-current fill-none">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <span v-if="disputedCount" class="order-status-badge">{{ disputedCount }}</span>
        </span>
        <span class="order-status-label">Disputes</span>
      </RouterLink>
    </div>
  </section>

  <!-- Quick nav, 4 tiles. Orders intentionally absent — the "My orders"
       stage strip above is the dedicated entry point for that surface. -->
  <div class="px-5 pt-4 pb-5 grid grid-cols-4 gap-2 bg-white">
    <RouterLink to="/purchases" class="home-nav-tile" aria-label="Marketplace purchases">
      <span class="home-nav-icon bg-warm text-navy-1 relative">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-current fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 01-8 0" />
        </svg>
      </span>
      <span class="home-nav-label">Purchases</span>
    </RouterLink>
    <RouterLink to="/client/wishlist" class="home-nav-tile" aria-label="Wishlist">
      <span class="home-nav-icon bg-coral-light text-coral relative">
        <IconHeart :size="20" />
        <NavCountBadge :count="wishlist.totalCount" tone="coral" />
      </span>
      <span class="home-nav-label">Wishlist</span>
    </RouterLink>
    <RouterLink to="/client/posts" class="home-nav-tile" aria-label="Your sew posts">
      <span class="home-nav-icon bg-teal-light text-teal relative">
        <IconMessage :size="20" />
        <NavCountBadge :count="myPosts.length" tone="navy" />
      </span>
      <span class="home-nav-label">Posts</span>
    </RouterLink>
    <RouterLink
      to="/client/profile/measurements"
      class="home-nav-tile"
      aria-label="Measurements"
    >
      <span class="home-nav-icon bg-gold-light/60 text-navy-1 relative">

        <IconRuler :size="20" />
        <NavCountBadge :count="6 - Math.round((measurementPct / 100) * 6)" tone="gold" />
      </span>
      <span class="home-nav-label">Sizes</span>
    </RouterLink>
  </div>

  <!-- KYC verify nudge. Shown until the user moves off tier 0. Coral so it
       reads as "needs attention" without being alarming. -->
  <RouterLink
    v-if="needsKycNudge"
    to="/settings/verification"
    class="px-5 py-3.5 bg-coral-light/40 border-b border-line/50 hover:bg-coral-light transition-colors flex items-center gap-3"
  >
    <span class="w-9 h-9 rounded-[12px] bg-coral-light grid place-items-center flex-shrink-0">
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-coral fill-none"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    </span>
    <div class="flex-1 min-w-0">
      <div class="text-sm font-bold text-ink-1">Verify your identity</div>
      <div class="text-[11px] text-ink-3 mt-0.5">
        Unlock payouts, premium designs, and Pro listings.
      </div>
    </div>
    <span class="text-[10px] font-bold text-coral">›</span>
  </RouterLink>

  <!-- Itta Plus upsell. Gold so it reads as a perk, not a warning.
       Hidden once the user is on Plus. -->
  <RouterLink
    v-if="needsPlusUpsell"
    to="/settings/subscription"
    class="px-5 py-3.5 bg-gold-light/30 border-b border-line/50 hover:bg-gold-light/60 transition-colors flex items-center gap-3"
  >
    <span class="w-9 h-9 rounded-[12px] bg-gold-light grid place-items-center flex-shrink-0">
      <svg viewBox="0 0 24 24" class="w-4 h-4 fill-gold-dark" aria-hidden="true">
        <polygon points="12 2 15 9 22 10 17 15 18 22 12 19 6 22 7 15 2 10 9 9 12 2" />
      </svg>
    </span>
    <div class="flex-1 min-w-0">
      <div class="text-sm font-bold text-ink-1">Try Itta Plus</div>
      <div class="text-[11px] text-ink-3 mt-0.5">
        Premium designs, priority creators, lower fees.
      </div>
    </div>
    <span class="text-[10px] font-bold text-gold-dark">›</span>
  </RouterLink>

  <!-- My rentals quick-link. Only shows when the user has at least one
       booking — otherwise the entry point is the Bridal rentals card
       on the home page. -->
  <RouterLink
    v-if="rentalsStore.totalActive > 0"
    to="/client/rentals"
    class="px-5 py-3.5 bg-warm/40 border-b border-line/50 hover:bg-warm transition-colors flex items-center gap-3"
  >
    <span class="w-9 h-9 rounded-[12px] bg-gold-light grid place-items-center flex-shrink-0 text-gold-dark">
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-current fill-none"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    </span>
    <div class="flex-1 min-w-0">
      <div class="text-sm font-bold text-ink-1">My rentals</div>
      <div class="text-[11px] text-ink-3 mt-0.5">
        {{ rentalsStore.totalActive }} active booking{{ rentalsStore.totalActive === 1 ? '' : 's' }}
      </div>
    </div>
    <span class="text-[10px] font-bold bg-gold text-navy-1 px-2 py-0.5 rounded-md tabular-nums">
      {{ rentalsStore.totalActive }}
    </span>
  </RouterLink>

  <!-- Shortlisted bids, edge-to-edge strip with a subtle gold-tint left edge. -->
  <RouterLink
    v-if="shortlistedCount > 0"
    to="/client/shortlist"
    class="px-5 py-3.5 bg-gold-light/40 border-b border-line/50 hover:bg-gold-light transition-colors flex items-center gap-3"
  >
    <span class="w-9 h-9 rounded-[12px] bg-gold-light grid place-items-center flex-shrink-0">
      <svg viewBox="0 0 24 24" class="w-4 h-4 fill-gold-dark" aria-hidden="true">
        <path
          d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
        />
      </svg>
    </span>
    <div class="flex-1 min-w-0">
      <div class="text-sm font-bold text-ink-1">Shortlisted bids</div>
      <div class="text-[11px] text-ink-3 mt-0.5">
        {{ shortlistedCount }} creator{{ shortlistedCount === 1 ? '' : 's' }} you're chatting with
      </div>
    </div>
    <span
      class="text-[10px] font-bold bg-gold text-navy-1 px-2 py-0.5 rounded-md tabular-nums"
    >
      {{ shortlistedCount }}
    </span>
  </RouterLink>

  <!-- Rewards — split into two compact cards side by side. Left card is
       tier + progress, right is coins + claim. Subtle warm fills, no big
       gradients or glows; numbers tween smoothly via useCountUp. -->
  <section v-if="game.tierDef" class="px-5 py-4 mt-2 grid grid-cols-2 gap-2.5 bg-white">
    <RouterLink
      to="/rewards"
      class="rewards-tile bg-gold-light/60 hover:bg-gold-light transition-colors"
    >
      <div class="flex items-center gap-2 mb-2">
        <TierBadge :tier="game.tierDef" size="sm" />
        <div class="min-w-0">
          <div class="text-[10px] font-bold tracking-wider uppercase text-navy-1/60 leading-none">
            Tier
          </div>
          <div class="text-sm font-bold text-navy-1 leading-tight mt-0.5 truncate">
            {{ game.tierDef.label }}
          </div>
        </div>
      </div>
      <template v-if="game.tierProgressInfo?.next">
        <div class="h-1.5 bg-white/70 rounded-full overflow-hidden">
          <div
            class="h-full bg-gold-dark rounded-full transition-[width] duration-700 ease-out"
            :style="{ width: `${game.tierProgressInfo.xpPct}%` }"
          />
        </div>
        <div class="text-[10px] font-bold text-navy-1/65 mt-1.5 truncate">
          {{ game.tierProgressInfo.xpPct }}% to {{ game.tierProgressInfo.next.label }}
        </div>
      </template>
      <div v-else class="text-[10px] font-bold text-teal mt-2">✦ Max tier</div>
    </RouterLink>

    <RouterLink
      to="/rewards"
      class="rewards-tile bg-warm hover:bg-warm/80 transition-colors relative"
    >
      <span
        v-if="game.claimableCount > 0"
        class="absolute top-2 right-2 inline-flex items-center gap-1 bg-coral text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full tracking-wider"
      >
        <span class="w-1 h-1 rounded-full bg-white animate-pulse" />
        {{ claimableDisplay }}
      </span>
      <div class="flex items-center gap-2 mb-2">
        <span class="w-7 h-7 rounded-full bg-gold-light grid place-items-center flex-shrink-0">
          <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 fill-gold-dark" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <text x="12" y="16" text-anchor="middle" fill="#0d1b2a" font-size="10" font-weight="900" font-family="system-ui, sans-serif">★</text>
          </svg>
        </span>
        <div class="min-w-0">
          <div class="text-[10px] font-bold tracking-wider uppercase text-navy-1/60 leading-none">
            Coins
          </div>
          <div class="font-display text-lg font-bold text-navy-1 tabular-nums leading-tight mt-0.5">
            {{ coinsDisplay.toLocaleString() }}
          </div>
        </div>
      </div>
      <div class="text-[10px] font-bold text-navy-1/65 truncate">
        <template v-if="game.claimableCount > 0">Claim now ›</template>
        <span v-else class="inline-flex items-center gap-1">
          Streak {{ streakDisplay }} day{{ streakDisplay === 1 ? '' : 's' }}
          <Icon name="fire" :size="12" class="text-coral" />
        </span>
      </div>
    </RouterLink>
  </section>

  <!-- Service shortcuts — spread evenly across the row. Easy to re-flow
       later if we add more items than fit (just swap to overflow-x-auto). -->
  <nav
    class="px-5 py-4 mt-2 flex justify-between bg-white"
    aria-label="Account services"
  >
    <RouterLink to="/settings/account" class="service-link">
      <span class="service-link-icon">
        <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-current fill-none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2" y="6" width="20" height="13" rx="2" />
          <line x1="2" y1="11" x2="22" y2="11" />
          <line x1="6" y1="15" x2="10" y2="15" />
        </svg>
      </span>
      <span class="service-link-label">Payment</span>
    </RouterLink>
    <RouterLink to="/settings/about" class="service-link">
      <span class="service-link-icon">
        <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-current fill-none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 18a9 9 0 1118 0" />
          <rect x="2" y="14" width="5" height="7" rx="1.5" />
          <rect x="17" y="14" width="5" height="7" rx="1.5" />
        </svg>
      </span>
      <span class="service-link-label">Help center</span>
    </RouterLink>
    <RouterLink to="/settings/about" class="service-link">
      <span class="service-link-icon">
        <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-current fill-none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
      </span>
      <span class="service-link-label">Suggestion</span>
    </RouterLink>
    <RouterLink to="/settings/about" class="service-link">
      <span class="service-link-icon">
        <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-current fill-none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      </span>
      <span class="service-link-label">Q&amp;A</span>
    </RouterLink>
  </nav>

  <!-- Activity peek, edge-to-edge rows (ActivityRow handles hairlines). -->
  <section v-if="recentActivity.length" class="bg-white mt-2">
    <div class="itta-section">
      <h2 class="itta-section-title">Recent activity</h2>
      <RouterLink to="/client/activity" class="itta-section-link">View all ›</RouterLink>
    </div>
    <div class="border-t border-line/50">
      <ActivityRow v-for="e in recentActivity" :key="e.id" :event="e" />
    </div>
  </section>

  <!-- Recommended for you — AliExpress's "More to love" pattern as a feed
       tail. 2-col design grid, 8 picks from trending (falls back to the
       general designs list when trending is empty). Skeletons hold the
       slot during the first fetch so the grid doesn't appear and vanish. -->
  <section class="px-5 pt-5 pb-6 bg-white mt-2">
    <h2 class="text-sm font-bold text-ink-1 mb-3">Recommended for you</h2>
    <div v-if="loadingRecommended" class="grid grid-cols-2 gap-3">
      <DesignCardSkeleton v-for="i in 4" :key="`rec-skel-${i}`" class="!w-full !h-auto aspect-[4/5]" />
    </div>
    <div v-else-if="recommended.length" class="grid grid-cols-2 gap-3">
      <DesignCard
        v-for="d in recommended.slice(0, 8)"
        :key="d.id"
        :design="d"
        :show-heart="false"
        class="!w-full !h-auto aspect-[4/5]"
      />
    </div>
    <div v-else class="text-center text-[12px] text-ink-3 py-6">
      Nothing to recommend just yet. Browse the marketplace to see picks here.
    </div>
  </section>

  <div class="h-4" />
</template>

<style scoped>
/* Compact icon-status tile used by the orders stage strip. Centred icon over
   a small label, no card frame — same family as the home-nav-tile but
   tighter so 5 fit comfortably. */
.order-status {
  @apply flex flex-col items-center gap-1 px-1 py-1.5 text-ink-1 hover:text-gold-dark transition-colors;
}
.order-status-icon {
  @apply w-9 h-9 grid place-items-center relative text-ink-1;
}
.order-status-label {
  @apply text-[10.5px] font-semibold text-ink-2 leading-tight text-center;
}
.order-status-badge {
  @apply absolute -top-0.5 -right-1 min-w-[16px] h-[16px] px-1 grid place-items-center text-[9px] font-bold text-white bg-coral rounded-full border-2 border-white tabular-nums;
}

/* Compact rewards tile. Subtle warm fill, no shadow, no gradient blob —
   designed to sit quietly in the dashboard rather than scream. The two
   tiles together occupy ~110px of vertical space (vs the old single card
   at ~280px). */
.rewards-tile {
  @apply rounded-[14px] p-3 block transition-colors active:scale-[0.99];
}

/* Service-link tile. Icon stacked over a tight label, no card frame —
   same family as the order-status tile, spread evenly across the row. */
.service-link {
  @apply flex flex-col items-center gap-1.5 text-ink-2 hover:text-gold-dark transition-colors;
}
.service-link-icon {
  @apply w-7 h-7 grid place-items-center text-ink-1;
}
.service-link-label {
  @apply text-[10.5px] font-semibold leading-tight whitespace-nowrap;
}
</style>
