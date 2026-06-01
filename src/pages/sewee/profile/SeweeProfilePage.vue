<script setup lang="ts">
// Sewee profile as a stat-first dashboard. Surfaces live activity (orders, wishlist,
// sew posts, measurements, rewards, recent activity) and links out to deep surfaces.
// Editable profile fields + sign-out live under /settings/profile and /settings.
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import ActivityRow from '@/components/domain/ActivityRow.vue';
import TierBadge from '@/components/gamification/TierBadge.vue';
import CoinChip from '@/components/gamification/CoinChip.vue';
import { ordersApi } from '@/services/api/orders';
import { sewPostsApi } from '@/services/api/sew-posts';
import { activityApi } from '@/services/api/activity';
import { shortlistedBidsForSewee } from '@/data/mock';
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
    auth.user ? sewPostsApi.listBySewee(auth.user.id) : Promise.resolve([] as SewPost[]),
    activityApi.list(3),
  ]);
  myOrders.value = allOrders;
  myPosts.value = posts;
  recentActivity.value = activity;
});

const activeOrders = computed(() => myOrders.value.filter((o) => o.status === 'active').length);
const shortlistedCount = computed(() => (auth.user ? shortlistedBidsForSewee(auth.user.id).length : 0));
const defaultProfile = computed(() => measurements.defaultProfile);
const measurementPct = computed(() => (defaultProfile.value ? completionPercent(defaultProfile.value) : 0));
const followerCount = computed(() => auth.user?.followerCount ?? 0);
const followingCount = computed(() => wishlist.followingCount);
</script>

<template>
  <HeroShell title="You" :back-fallback="auth.dashboardPath()">
    <template #action>
      <RouterLink
        to="/settings/profile"
        class="w-9 h-9 rounded-full bg-white/10 grid place-items-center hover:bg-white/20 transition-colors"
        aria-label="Edit profile"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-white fill-none"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 113 3L7 19l-4 1 1-4z" />
        </svg>
      </RouterLink>
    </template>

    <div v-if="auth.user" class="flex items-center gap-3.5">
      <AppAvatar :name="auth.user.name" size="lg" tone="gold" />
      <div class="min-w-0 flex-1">
        <div class="font-display text-xl truncate">{{ auth.user.name }}</div>
        <div class="text-[11px] text-white/55 flex items-center gap-1.5 mt-0.5">
          <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-gold fill-none" stroke-width="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          {{ auth.user.location ?? 'Nigeria' }}
        </div>
        <div v-if="auth.user.fashionId" class="text-[10px] text-gold/80 font-bold tracking-wider mt-1">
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

  <!-- Dashboard tiles -->
  <section class="px-5 -mt-3 relative z-10 grid grid-cols-2 gap-2.5">
    <RouterLink to="/sewee/orders" class="dash-tile">
      <span class="dash-icon bg-gold-light">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-gold-dark fill-none" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18M9 21V9" />
        </svg>
      </span>
      <div class="dash-text">
        <span class="dash-label">Active orders</span>
        <span class="dash-value">{{ activeOrders }}</span>
      </div>
    </RouterLink>

    <RouterLink to="/sewee/wishlist" class="dash-tile">
      <span class="dash-icon bg-coral-light">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-coral fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
        </svg>
      </span>
      <div class="dash-text">
        <span class="dash-label">Wishlist</span>
        <span class="dash-value">{{ wishlist.totalCount }}</span>
      </div>
    </RouterLink>

    <RouterLink to="/sewee/posts" class="dash-tile">
      <span class="dash-icon bg-teal-light">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-teal fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
      </span>
      <div class="dash-text">
        <span class="dash-label">Your sew posts</span>
        <span class="dash-value">{{ myPosts.length }}</span>
      </div>
    </RouterLink>

    <RouterLink
      :to="defaultProfile ? `/sewee/profile/measurements/${defaultProfile.id}` : '/sewee/profile/measurements'"
      class="dash-tile"
    >
      <span class="dash-icon bg-warm">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="9" width="18" height="6" rx="1" />
          <line x1="7" y1="11" x2="7" y2="13" />
          <line x1="11" y1="11" x2="11" y2="13" />
          <line x1="15" y1="11" x2="15" y2="13" />
        </svg>
      </span>
      <div class="dash-text">
        <span class="dash-label">Measurements</span>
        <span class="dash-value">{{ measurementPct }}<span class="text-xs text-ink-3">%</span></span>
      </div>
    </RouterLink>
  </section>

  <!-- Shortlisted bids row -->
  <RouterLink
    v-if="shortlistedCount > 0"
    to="/sewee/shortlist"
    class="mx-5 mt-4 bg-white border-[1.5px] border-gold rounded-card p-4 shadow-card hover:bg-gold-light/40 transition-colors flex items-center gap-3"
  >
    <span class="w-9 h-9 rounded-[12px] bg-gold-light grid place-items-center flex-shrink-0">
      <svg viewBox="0 0 24 24" class="w-4 h-4 fill-gold-dark" aria-hidden="true">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
      </svg>
    </span>
    <div class="flex-1 min-w-0">
      <div class="text-sm font-bold text-ink-1">Shortlisted bids</div>
      <div class="text-[11px] text-ink-3 mt-0.5">
        {{ shortlistedCount }} fashioner{{ shortlistedCount === 1 ? '' : 's' }} you're chatting with
      </div>
    </div>
    <span class="text-[10px] font-extrabold bg-gold text-navy-1 px-2 py-0.5 rounded-md tabular-nums">
      {{ shortlistedCount }}
    </span>
    <span class="text-lg text-ink-3">›</span>
  </RouterLink>

  <!-- Rewards card -->
  <RouterLink
    v-if="game.tierDef"
    to="/rewards"
    class="mx-5 mt-4 block bg-white border border-line rounded-card p-4 shadow-card hover:border-gold transition-colors"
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

  <!-- Activity peek -->
  <template v-if="recentActivity.length">
    <div class="itta-section">
      <h2 class="itta-section-title">Recent activity</h2>
      <RouterLink to="/sewee/activity" class="itta-section-link">View all ›</RouterLink>
    </div>
    <div class="px-5 grid gap-2 mb-2">
      <ActivityRow v-for="e in recentActivity" :key="e.id" :event="e" />
    </div>
  </template>

  <!-- Quick links -->
  <section class="px-5 mt-4 pb-10 grid grid-cols-3 gap-2">
    <RouterLink to="/search" class="quick-link">
      <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <span>Search</span>
    </RouterLink>
    <RouterLink to="/sewee/notifications" class="quick-link">
      <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round">
        <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 01-3.46 0" />
      </svg>
      <span>Alerts</span>
    </RouterLink>
    <RouterLink to="/settings" class="quick-link">
      <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
      </svg>
      <span>Settings</span>
    </RouterLink>
  </section>
</template>

<style scoped>
.dash-tile {
  @apply bg-white border border-line rounded-card px-3.5 py-3.5 flex items-center gap-3 hover:border-gold transition-colors;
}
.dash-icon {
  @apply w-9 h-9 rounded-[12px] grid place-items-center flex-shrink-0;
}
.dash-text {
  @apply flex flex-col min-w-0;
}
.dash-label {
  @apply text-[10px] text-ink-3 font-bold tracking-wider uppercase;
}
.dash-value {
  @apply text-xl font-extrabold text-navy-1 font-display leading-none mt-1;
}
.quick-link {
  @apply bg-white border border-line rounded-card px-2 py-3 flex flex-col items-center gap-1 text-[11px] font-bold text-ink-1 hover:border-gold transition-colors;
}
</style>
