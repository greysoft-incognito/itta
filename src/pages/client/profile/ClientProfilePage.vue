<script setup lang="ts">
// Client profile as a stat-first dashboard. Surfaces live activity (orders,
// wishlist, sew posts, measurements, rewards, recent activity) and links out
// to deep surfaces. Editable profile fields + sign-out live under
// /settings/profile and /settings, this page is read-only.
defineOptions({ name: 'ClientProfilePage' });
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import ActivityRow from '@/components/domain/ActivityRow.vue';
import ClientProfileHero from '@/components/domain/ClientProfileHero.vue';
import FollowsDrawer, { type FollowsTab } from '@/components/domain/FollowsDrawer.vue';
import ClientOrderStatusStrip from '@/components/domain/ClientOrderStatusStrip.vue';
import ClientProfileQuickNav from '@/components/domain/ClientProfileQuickNav.vue';
import ClientProfileBanners from '@/components/domain/ClientProfileBanners.vue';
import ClientProfileRewards from '@/components/domain/ClientProfileRewards.vue';
import ClientProfileServices from '@/components/domain/ClientProfileServices.vue';
import ClientProfileRecommended from '@/components/domain/ClientProfileRecommended.vue';
import { ordersApi } from '@/services/api/orders';
import { sewPostsApi } from '@/services/api/sew-posts';
import { activityApi } from '@/services/api/activity';
import { bidsApi } from '@/services/api/bids';
import { designsApi } from '@/services/api/designs';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { useAuthStore } from '@/stores/auth';
import { useWishlistStore } from '@/stores/wishlist';
import { rentalsApi } from '@/services/api/rentals';
import { marketplaceOrdersApi } from '@/services/api/marketplaceOrders';
import { tailoringBucket, shopBucket, rentalBucket } from '@/utils/order-buckets';
import type { OrderStageBucket } from '@/utils/order-buckets';
import { useMeasurementsStore } from '@/stores/measurements';
import { useGamificationStore } from '@/stores/gamification';
import { useCountUp } from '@/composables/useCountUp';
import { completionPercent } from '@/utils/measurements';
import {
  isDemoEmail,
  DEMO_CLIENT,
  DEMO_CLIENT_ORDERS,
  DEMO_CLIENT_POSTS,
} from '@/utils/demo-account';
import type { ActivityEvent, Client, Order, SewPost } from '@/types/domain';

const auth = useAuthStore();
const router = useRouter();

// Follows drawer (Following | Followers), opened from the hero stats.
const followsOpen = ref(false);
const followsTab = ref<FollowsTab>('following');
function openFollows(tab: FollowsTab) {
  followsTab.value = tab;
  followsOpen.value = true;
}

// DEMO-ONLY: seed figures for the screenshot account.
const isDemo = computed(() => isDemoEmail(auth.authUser?.email));
const wishlist = useWishlistStore();
const measurements = useMeasurementsStore();
const game = useGamificationStore();

// Active-rentals count for the profile tile (bookings still in flight).
const { data: myRentals, send: reloadRentals } = useRequest(() => rentalsApi.mine(), {
  immediate: true,
  initialData: [],
});
const activeRentalsCount = computed(() =>
  isDemo.value
    ? DEMO_CLIENT.activeRentals
    : (myRentals.value ?? []).filter(
        (r) => !['returned', 'completed', 'cancelled'].includes(r.status),
      ).length,
);

// Marketplace purchases, feeds the "My orders" strip counts so the
// badges cover the same three kinds the /client/orders?status= filter
// spans (tailoring + shop + rental).
const { data: myPurchasesRes, send: reloadPurchases } = useRequest(
  () => marketplaceOrdersApi.mine({ perPage: 50 }),
  {
    immediate: true,
  },
);

const myOrders = ref<Order[]>([]);
const myPosts = ref<SewPost[]>([]);
const recentActivity = ref<ActivityEvent[]>([]);

async function loadDashboard(force = false): Promise<void> {
  await measurements.load(force);
  // DEMO-ONLY: seed orders + posts (counts only) and skip the live fetch.
  if (isDemo.value) {
    myOrders.value = DEMO_CLIENT_ORDERS;
    myPosts.value = DEMO_CLIENT_POSTS;
    return;
  }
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
}
onMounted(() => loadDashboard());

const { data: shortlistedBids, send: reloadShortlist } = useRequest(
  () => bidsApi.shortlistedForClient(),
  {
    immediate: true,
    initialData: [],
  },
);

// Trending designs feed the "Recommended for you" grid at the bottom of the
// dashboard, mirrors AliExpress's "More to love" tail. Fall back to a
// general designs list if trending is empty (cold-start / fresh accounts),
// so the section is rarely blank.
const { data: trendingRes, loading: loadingTrending } = useRequest(() => designsApi.trending(), {
  immediate: true,
});
const { data: fallbackRes } = useRequest(() => designsApi.list({ perPage: 12 }), {
  immediate: true,
});
const recommended = computed(() => {
  const base =
    trendingRes.value && trendingRes.value.length > 0
      ? trendingRes.value
      : (fallbackRes.value?.data ?? []);
  return base.map((d) => ({ ...d, bookmarked: wishlist.hasDesign(d.id) }));
});
const loadingRecommended = computed(() => loadingTrending.value && !recommended.value.length);

const shortlistedCount = computed(() =>
  isDemo.value
    ? DEMO_CLIENT.shortlistedCount
    : shortlistedBids.value.filter((b) => b.status === 'shortlisted').length,
);
const defaultProfile = computed(() => measurements.defaultProfile);
const measurementPct = computed(() => {
  if (isDemo.value) return DEMO_CLIENT.measurementPct;
  return defaultProfile.value ? completionPercent(defaultProfile.value) : 0;
});
const followerCount = computed(() => auth.user?.followerCount ?? 0);
const followingCount = computed(() =>
  isDemo.value ? DEMO_CLIENT.followingCount : wishlist.followingCount,
);
const client = computed(() => auth.user as Client | null);
const wishlistCount = computed(() =>
  isDemo.value ? DEMO_CLIENT.wishlistCount : wishlist.totalCount,
);
const claimableCount = computed(() => (isDemo.value ? DEMO_CLIENT.claimable : game.claimableCount));

// Per-stage order counters for the AliExpress-style status strip. Each
// tile links to /client/orders?status=<bucket>; the hub filters ALL
// THREE kinds (tailoring + shop + rental) with the shared mappers in
// utils/order-buckets.ts, so the badges count across the same three
// sources with the same mappers, a badge's number must equal the rows
// the tap reveals. Delivered/To-review partition tailoring's completed
// set (reviewed vs not); a row is in exactly one bucket.
const stageBuckets = computed(() => {
  const buckets: OrderStageBucket[] = [
    ...myOrders.value.map(tailoringBucket),
    ...(myPurchasesRes.value?.data ?? []).map((o) => shopBucket(o.status)),
    ...(myRentals.value ?? []).map((r) => rentalBucket(r.status)),
  ];
  const count = (b: OrderStageBucket) => buckets.filter((x) => x === b).length;
  return {
    inProgress: count('in-progress'),
    delivered: count('delivered'),
    toReview: count('to-review'),
    disputed: count('disputed'),
  };
});
const inProgressCount = computed(() => stageBuckets.value.inProgress);
const toReviewCount = computed(() => stageBuckets.value.toReview);
const disputedCount = computed(() => stageBuckets.value.disputed);
const completedCount = computed(() => stageBuckets.value.delivered);

// Gating banners. Both check the active account's state, KYC is per-profile,
// plusSubscriber lives on the Client shape. Skip rendering when the answer
// to the nudge has already happened.
// Suppressed for the demo account so the screenshot reads as a polished,
// fully-verified profile rather than showing verification nudges.
const needsKycNudge = computed(() => !isDemo.value && (auth.kyc?.tier ?? 0) === 0);
const needsPlusUpsell = computed(
  () => !isDemo.value && !(auth.user as Client | null)?.plusSubscriber,
);

// Animated counters for the rewards card mini-stats. Each tween smoothly
// ticks the displayed number whenever the underlying value changes (claim a
// quest → coins counter ticks up; new day open → streak counter ticks up).
const coinsDisplay = useCountUp(() => (isDemo.value ? DEMO_CLIENT.coins : (game.coins ?? 0)), 700);
const streakDisplay = useCountUp(
  () => (isDemo.value ? DEMO_CLIENT.streak : (game.profile?.streak.current ?? 0)),
  500,
);
const claimableDisplay = useCountUp(
  () => (isDemo.value ? DEMO_CLIENT.claimable : (game.claimableCount ?? 0)),
  400,
);

usePageRefresh(() =>
  Promise.all([loadDashboard(true), reloadRentals(), reloadPurchases(), reloadShortlist()]),
);
</script>

<template>
  <!-- ── Section 1: Profile (identity + stats) ─────────────────────── -->
  <section class="page-section">
    <ClientProfileHero
      :user="client"
      :kyc="auth.kyc"
      :tier-def="game.tierDef"
      :follower-count="followerCount"
      :following-count="followingCount"
      :post-count="myPosts.length"
      @followers="openFollows('followers')"
      @following="openFollows('following')"
      @posts="router.push('/client/my-requests')"
    />
  </section>

  <!-- ── Section 2: My rentals + Shortlisted bids (standalone) ─────── -->
  <section v-if="activeRentalsCount > 0 || shortlistedCount > 0" class="page-section">
    <ClientProfileBanners
      :include="['rentals', 'shortlist']"
      :rentals-active-count="activeRentalsCount"
      :shortlisted-count="shortlistedCount"
    />
  </section>

  <!-- Transient nudges (verify identity / Premium), own strip so they
       can appear and disappear without reshaping the sections around them. -->
  <section v-if="needsKycNudge || needsPlusUpsell" class="page-section">
    <ClientProfileBanners
      :include="['kyc', 'plus']"
      :needs-kyc-nudge="needsKycNudge"
      :needs-plus-upsell="needsPlusUpsell"
    />
  </section>

  <!-- ── Section 2: My orders (standalone) ─────────────────────────── -->
  <section class="page-section">
    <ClientOrderStatusStrip
      :in-progress-count="inProgressCount"
      :completed-count="completedCount"
      :to-review-count="toReviewCount"
      :disputed-count="disputedCount"
    />
  </section>

  <!-- ── Section 3: Quick-nav + tier & coins (one section) ─────────── -->
  <section class="page-section">
    <ClientProfileQuickNav
      :wishlist-count="wishlistCount"
      :post-count="myPosts.length"
      :measurement-pct="measurementPct"
    />
    <ClientProfileRewards
      :tier-def="game.tierDef"
      :tier-progress-info="game.tierProgressInfo"
      :coins-display="coinsDisplay"
      :streak-display="streakDisplay"
      :claimable-display="claimableDisplay"
      :claimable-count="claimableCount"
    />
  </section>

  <ClientProfileServices />

  <!-- Activity peek, edge-to-edge rows (ActivityRow handles hairlines). -->
  <section v-if="recentActivity.length" class="bg-white mt-2">
    <div class="itta-section">
      <h2 class="itta-section-title">Recent activity</h2>
      <RouterLink to="/client/activity" class="itta-section-link">View all ›</RouterLink>
    </div>
    <div class="border-t border-cui-line">
      <ActivityRow v-for="e in recentActivity" :key="e.id" :event="e" />
    </div>
  </section>

  <ClientProfileRecommended :designs="recommended" :loading="loadingRecommended" />

  <FollowsDrawer v-model="followsOpen" :tab="followsTab" :follower-count="followerCount" />

  <div class="h-4" />
</template>
