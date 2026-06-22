<script setup lang="ts">
// Client profile as a stat-first dashboard. Surfaces live activity (orders, wishlist,
// sew posts, measurements, rewards, recent activity) and links out to deep surfaces.
// Editable profile fields + sign-out live under /settings/profile and /settings.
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
import IconBox from '@/components/icons/IconBox.vue';
import IconHeart from '@/components/icons/IconHeart.vue';
import IconMessage from '@/components/icons/IconMessage.vue';
import IconRuler from '@/components/icons/IconRuler.vue';
import { ordersApi } from '@/services/api/orders';
import { sewPostsApi } from '@/services/api/sew-posts';
import { activityApi } from '@/services/api/activity';
import { bidsApi } from '@/services/api/bids';
import { useRequest } from '@/services/alova';
import { useAuthStore } from '@/stores/auth';
import { useWishlistStore } from '@/stores/wishlist';
import { useMeasurementsStore } from '@/stores/measurements';
import { useGamificationStore } from '@/stores/gamification';
import { completionPercent } from '@/data/measurements-mock';
import type { ActivityEvent, Order, SewPost } from '@/types/domain';

const auth = useAuthStore();
const wishlist = useWishlistStore();
const measurements = useMeasurementsStore();
const game = useGamificationStore();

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

const activeOrders = computed(() => myOrders.value.filter((o) => o.status === 'active').length);
const shortlistedCount = computed(() => shortlistedBids.value.length);
const defaultProfile = computed(() => measurements.defaultProfile);
const measurementPct = computed(() =>
  defaultProfile.value ? completionPercent(defaultProfile.value) : 0,
);
const followerCount = computed(() => auth.user?.followerCount ?? 0);
const followingCount = computed(() => wishlist.followingCount);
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
      <AppAvatar :src="auth.user.avatarUrl" :name="auth.user.name" size="lg" tone="gold" />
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
        <div class="text-base font-extrabold font-display">{{ followerCount }}</div>
        <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">FOLLOWERS</div>
      </div>
      <div class="text-center border-l border-white/10">
        <div class="text-base font-extrabold font-display">{{ followingCount }}</div>
        <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">FOLLOWING</div>
      </div>
      <div class="text-center border-l border-white/10">
        <div class="text-base font-extrabold font-display">{{ myPosts.length }}</div>
        <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">POSTS</div>
      </div>
    </div>
  </HeroShell>

  <!-- Dashboard, 4 icon tiles with count badges, matches the home nav row. -->
  <div class="px-5 py-5 grid grid-cols-4 gap-2">
    <RouterLink to="/client/orders" class="home-nav-tile" aria-label="Active orders">
      <span class="home-nav-icon bg-gold-light text-gold-dark relative">
        <IconBox :size="20" />
        <NavCountBadge :count="activeOrders" tone="teal" />
      </span>
      <span class="home-nav-label">Orders</span>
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
    <RouterLink to="/client/profile/measurements" class="home-nav-tile" aria-label="Measurements">
      <span class="home-nav-icon bg-warm text-navy-1 relative">
        <IconRuler :size="20" />
        <NavCountBadge :count="6 - Math.round((measurementPct / 100) * 6)" tone="gold" />
      </span>
      <span class="home-nav-label">Sizes</span>
    </RouterLink>
  </div>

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
      class="text-[10px] font-extrabold bg-gold text-navy-1 px-2 py-0.5 rounded-md tabular-nums"
    >
      {{ shortlistedCount }}
    </span>
  </RouterLink>

  <!-- Rewards, edge-to-edge strip. -->
  <RouterLink
    v-if="game.tierDef"
    to="/rewards"
    class="block px-5 py-4 bg-white border-b border-line/50 hover:bg-warm/40 transition-colors"
  >
    <header class="flex items-center gap-3 mb-1">
      <TierBadge :tier="game.tierDef" size="sm" />
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-ink-1">Rewards · {{ game.tierDef.label }}</div>
        <div v-if="game.tierProgressInfo?.next" class="text-[11px] text-ink-3 mt-0.5">
          {{ game.tierProgressInfo.xpPct }}% to {{ game.tierProgressInfo.next.label }}
        </div>
        <div v-else class="text-[11px] text-teal font-bold mt-0.5">Max tier ✦</div>
      </div>
      <CoinChip size="md" />
    </header>
    <div class="h-1 mt-2 bg-warm rounded-full overflow-hidden">
      <div
        class="h-full bg-gold transition-[width] duration-500 ease-out"
        :style="{ width: `${game.tierProgressInfo?.xpPct ?? 100}%` }"
      />
    </div>
  </RouterLink>

  <!-- Activity peek, edge-to-edge rows (ActivityRow handles hairlines). -->
  <template v-if="recentActivity.length">
    <div class="itta-section">
      <h2 class="itta-section-title">Recent activity</h2>
      <RouterLink to="/client/activity" class="itta-section-link">View all ›</RouterLink>
    </div>
    <div class="border-t border-line/50">
      <ActivityRow v-for="e in recentActivity" :key="e.id" :event="e" />
    </div>
  </template>

  <div class="h-4" />
</template>

<style scoped></style>
