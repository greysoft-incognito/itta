<script setup lang="ts">
// Tailor profile as a stat-first dashboard. Surfaces earnings, performance, active work,
// rewards. Editable profile fields + sign-out moved to /settings/profile and /settings.
defineOptions({ name: 'TailorProfileEditorPage' });
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import Icon from '@/components/icons/Icon.vue';
import NotificationsBell from '@/components/layout/NotificationsBell.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppBadge from '@/components/ui/AppBadge.vue';
import AccountSwitcher from '@/components/domain/AccountSwitcher.vue';
import VerifiedBadge from '@/components/domain/VerifiedBadge.vue';
import TierBadge from '@/components/gamification/TierBadge.vue';
import CoinChip from '@/components/gamification/CoinChip.vue';
import { ordersApi } from '@/services/api/orders';
import { tailorInboxApi, type TailorInboxItem } from '@/services/api/tailor-inbox';
import { tailorsApi } from '@/services/api/tailors';
import { designsApi } from '@/services/api/designs';
import { tailorPayoutsApi } from '@/services/api/tailor-payouts';
import { useRequest } from '@/services/alova';
import { reliabilityLabel, effectiveRating } from '@/utils/deadline';
import { discoveryScore, discoveryInputFor, visibilityTier } from '@/utils/discovery';
import { useAuthStore } from '@/stores/auth';
import { useWishlistStore } from '@/stores/wishlist';
import { useGamificationStore } from '@/stores/gamification';
import { formatNaira } from '@/utils/format';
import type { Tailor, Order, Review } from '@/types/domain';

const auth = useAuthStore();
const wishlist = useWishlistStore();
const game = useGamificationStore();

const me = computed(() => auth.user as Tailor | null);

// The tailor's own designs, fetched server-side. The backend's `providerId`
// filter maps to the owning USER id, so use the auth user's id — NOT the profile
// id on `auth.user`/`me`.
const { data: res } = useRequest(
  () => designsApi.list({ providerId: auth.authUser?.id, perPage: 50 }),
  { immediate: !!auth.authUser },
);
const designs = computed(() => res.value?.data ?? []);

const { data: balance } = useRequest(() => tailorPayoutsApi.balance(), { immediate: true });

const jobs = ref<Order[]>([]);
const inbox = ref<TailorInboxItem[]>([]);
const reviews = ref<Review[]>([]);

onMounted(async () => {
  if (!me.value) return;
  const [orders, inboxList, revs] = await Promise.all([
    ordersApi.list({ perPage: 100 }),
    tailorInboxApi.list({ perPage: 100 }),
    tailorsApi.reviews(me.value.id),
  ]);
  jobs.value = (orders.data ?? []).filter((o) => o.status === 'active');
  inbox.value = inboxList.data ?? [];
  reviews.value = revs;
});

// Performance
const reliability = computed(() => {
  const score = me.value?.reliabilityScore;
  if (score == null) return null;
  return { score, ...reliabilityLabel(score) };
});
const effRating = computed(() => {
  if (!me.value) return 0;
  const score = me.value.reliabilityScore;
  return score == null ? me.value.rating : effectiveRating(me.value.rating, score);
});

// Earnings — read from tailorPayoutsApi.balance() so the strip, the home
// "PAYABLE" tile and the payouts page all show the same numbers.
const earningsAvailable = computed(() => balance.value?.available ?? 0);
const earningsClearing = computed(() => balance.value?.pendingClearance ?? 0);
const earningsLifetime = computed(() => balance.value?.lifetime ?? 0);

// Active work
const activeJobs = computed(() => jobs.value.length);
const newRequests = computed(() => inbox.value.filter((i) => i.status === 'new').length);
const catalogCount = computed(() => me.value?.catalogs?.length ?? 0);
const designCount = computed(() => designs.value.length);

// Follow stats
const followerCount = computed(() => me.value?.followerCount ?? 0);
const followingCount = computed(() => wishlist.followingCount);

// Visibility, composite discovery score → tier label + concrete advice.
const visibility = computed(() => {
  if (!me.value) return null;
  const score = discoveryScore(discoveryInputFor(me.value));
  return { score, ...visibilityTier(score) };
});
const visibilityAdvice = computed(() => {
  if (!me.value || !visibility.value) return '';
  if (visibility.value.key === 'featured') return "You're discoverable across all rails.";
  const rel = me.value.reliabilityScore ?? 70;
  if (rel < 70) return 'Improve on-time delivery to lift your reach.';
  if (me.value.rating < 4.3) return 'Raise your rating to get featured.';
  return 'Stay active, recent completed jobs boost reach.';
});
</script>

<template>
  <template v-if="me">
    <!-- Sticky white header — same flat idiom as ClientProfileHero (which
         replaced the navy HeroShell profile treatment): small avatar + bold
         name share the row with the bell + settings gear. -->
    <header
      class="sticky top-0 z-40 bg-white px-5 pb-3 flex items-center justify-between gap-3"
      style="padding-top: max(0.875rem, env(safe-area-inset-top))"
    >
      <div class="flex items-center gap-2.5 min-w-0 flex-1">
        <AppAvatar :src="me.avatarUrl" :name="me.name" size="sm" tone="gold" />
        <div class="min-w-0 flex-1 flex items-center gap-1.5">
          <span class="text-[15px] font-bold text-ink-1 truncate">{{ me.name }}</span>
          <VerifiedBadge :kyc="auth.kyc" :size="14" />
          <AccountSwitcher tone="dark" :size="14" />
          <AppBadge v-if="me.proSubscriber" tone="gold" filled>PRO</AppBadge>
        </div>
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <NotificationsBell tone="light" :size="22" />
        <RouterLink
          to="/settings"
          class="w-9 h-9 grid place-items-center text-ink-1 transition-colors"
          aria-label="Settings"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 fill-none stroke-current"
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
      </div>
    </header>

    <!-- Hero body — white surface, gold doodles, meta row + stat strip,
         mirroring ClientProfileHero. Third stat cell is tailor-specific
         (ON-TIME reliability instead of POSTS). -->
    <section class="relative overflow-hidden bg-white px-5 pt-1 pb-5">
      <HeroDecor tone="gold" />
      <div class="relative z-10 grid gap-4">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0 flex flex-col gap-1">
            <div class="text-[11px] text-ink-3 flex items-center gap-1 min-w-0">
              <svg
                viewBox="0 0 24 24"
                class="w-3 h-3 stroke-gold-dark fill-none shrink-0"
                stroke-width="2"
                aria-hidden="true"
              >
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span class="truncate">{{ me.location ?? 'Nigeria' }}</span>
            </div>
            <span class="text-[10px] font-bold text-gold-dark tracking-[0.22em]">
              {{ me.fashionId }}
            </span>
          </div>
          <TierBadge v-if="game.tierDef" :tier="game.tierDef" size="sm" />
        </div>

        <div class="grid grid-cols-3 bg-warm/50 border border-line/40 rounded-xl p-3">
          <div class="text-center">
            <div class="text-base font-bold text-ink-1 font-display">{{ followerCount }}</div>
            <div class="text-[8.5px] text-ink-3 font-semibold tracking-wider">FOLLOWERS</div>
          </div>
          <div class="text-center border-l border-line/40">
            <div class="text-base font-bold text-ink-1 font-display">{{ followingCount }}</div>
            <div class="text-[8.5px] text-ink-3 font-semibold tracking-wider">FOLLOWING</div>
          </div>
          <div v-if="reliability" class="text-center border-l border-line/40">
            <div
              class="text-base font-bold font-display"
              :class="{
                'text-teal': reliability.tone === 'teal',
                'text-gold-dark': reliability.tone === 'gold',
                'text-coral': reliability.tone === 'coral',
              }"
            >
              {{ reliability.score }}<span class="text-xs text-ink-3">%</span>
            </div>
            <div class="text-[8.5px] text-ink-3 font-semibold tracking-wider">ON-TIME</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Earnings strip, full-bleed 3-col with shared hairlines, no card frames. -->
    <section class="grid grid-cols-3 bg-white border-y border-line/50 divide-x divide-line/50 mt-2">
      <div class="px-3 py-4">
        <div class="text-[10px] text-ink-3 font-bold tracking-wider uppercase">Payable</div>
        <div class="font-display text-lg font-bold text-navy-1 mt-1 tabular-nums">
          {{ formatNaira(earningsAvailable, { compact: true }) }}
        </div>
      </div>
      <div class="px-3 py-4">
        <div class="text-[10px] text-ink-3 font-bold tracking-wider uppercase">Clearing</div>
        <div class="font-display text-lg font-bold text-teal mt-1 tabular-nums">
          {{ formatNaira(earningsClearing, { compact: true }) }}
        </div>
      </div>
      <div class="px-3 py-4 bg-gold-light/40">
        <div class="text-[10px] text-gold-dark font-bold tracking-wider uppercase">Lifetime</div>
        <div class="font-display text-lg font-bold text-gold-dark mt-1 tabular-nums">
          {{ formatNaira(earningsLifetime, { compact: true }) }}
        </div>
      </div>
    </section>
    <RouterLink
      to="/tailor/payouts"
      class="bg-white border-b border-line/50 px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <span class="w-10 h-10 rounded-[14px] bg-teal-light grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-teal fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
          <line x1="6" y1="14" x2="10" y2="14" />
        </svg>
      </span>
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-ink-1">Payouts</div>
        <div class="text-[11px] text-ink-3 mt-0.5">Withdraw earnings to your bank</div>
      </div>
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-ink-3 fill-none"
        stroke-width="2.5"
        stroke-linecap="round"
      >
        <polyline points="9 18 15 12 9 6" />
      </svg>
    </RouterLink>

    <!-- Performance grid, full-bleed 2x2 quadrant. -->
    <section
      class="grid grid-cols-2 bg-white border-b border-line/50 divide-x divide-y divide-line/50"
    >
      <RouterLink to="/tailor/reviews" class="dash-cell">
        <span class="dash-icon bg-gold-light text-gold-dark">
          <svg viewBox="0 0 24 24" class="w-4 h-4 fill-current" aria-hidden="true">
            <path
              d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
            />
          </svg>
        </span>
        <div class="dash-text">
          <span class="dash-label">Rating</span>
          <span class="dash-value">{{ effRating.toFixed(1) }}</span>
          <span class="text-[10px] text-ink-3">{{ me.reviewCount }} reviews</span>
        </div>
      </RouterLink>

      <RouterLink to="/tailor/jobs" class="dash-cell">
        <span class="dash-icon bg-teal-light text-teal">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-current fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"
            />
          </svg>
        </span>
        <div class="dash-text">
          <span class="dash-label">Active jobs</span>
          <span class="dash-value">{{ activeJobs }}</span>
        </div>
      </RouterLink>

      <RouterLink to="/tailor/requests" class="dash-cell">
        <span class="dash-icon bg-coral-light text-coral">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-current fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
            <path
              d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"
            />
          </svg>
        </span>
        <div class="dash-text">
          <span class="dash-label">New requests</span>
          <span class="dash-value">{{ newRequests }}</span>
        </div>
      </RouterLink>

      <RouterLink to="/tailor/listings" class="dash-cell">
        <span class="dash-icon bg-warm text-navy-1">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-current fill-none"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="M3 3h7v7H3z" />
            <path d="M14 3h7v7h-7z" />
            <path d="M14 14h7v7h-7z" />
            <path d="M3 14h7v7H3z" />
          </svg>
        </span>
        <div class="dash-text">
          <span class="dash-label">Listings</span>
          <span class="dash-value">{{ designCount }}</span>
          <span class="text-[10px] text-ink-3"
            >{{ catalogCount }} catalog{{ catalogCount === 1 ? '' : 's' }}</span
          >
        </div>
      </RouterLink>
    </section>

    <!-- Visibility, edge-to-edge strip. -->
    <section v-if="visibility" class="px-5 py-4 bg-white border-b border-line/50">
      <header class="flex items-center justify-between mb-2">
        <div class="text-[10px] font-bold text-ink-3 tracking-wider">VISIBILITY</div>
        <span
          :class="[
            'text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider uppercase',
            visibility.tone === 'teal' && 'bg-teal-light text-teal',
            visibility.tone === 'gold' && 'bg-gold-light text-gold-dark',
            visibility.tone === 'coral' && 'bg-coral-light text-coral',
            visibility.tone === 'navy' && 'bg-warm text-navy-1',
          ]"
        >
          {{ visibility.label }}
        </span>
      </header>
      <div class="h-1.5 mt-1 bg-warm rounded-full overflow-hidden">
        <div
          class="h-full bg-gold transition-[width] duration-500 ease-out"
          :style="{ width: `${Math.round(visibility.score * 100)}%` }"
        />
      </div>
      <p class="text-[11px] text-ink-3 mt-2 leading-snug">{{ visibilityAdvice }}</p>
    </section>

    <!-- Rewards, edge-to-edge strip. -->
    <RouterLink
      v-if="game.tierDef"
      to="/rewards"
      class="block px-5 py-4 bg-white border-b border-line/50 hover:bg-warm/40 transition-colors"
    >
      <header class="flex items-center gap-3">
        <TierBadge :tier="game.tierDef" size="sm" />
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-ink-1">Rewards · {{ game.tierDef.label }}</div>
          <div v-if="game.tierProgressInfo?.next" class="text-[11px] text-ink-3 mt-0.5">
            {{ game.tierProgressInfo.xpPct }}% to {{ game.tierProgressInfo.next.label }}
          </div>
          <div v-else class="text-[11px] text-teal font-bold mt-0.5 inline-flex items-center gap-1">
            Max tier
            <Icon name="sparkle" :size="11" aria-hidden="true" />
          </div>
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

    <div class="h-10" />
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Not signed in.</main>
</template>

<style scoped>
.dash-cell {
  @apply flex items-center gap-3 px-4 py-4 hover:bg-warm/40 transition-colors;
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
  @apply text-xl font-bold text-navy-1 font-display leading-none mt-1;
}
</style>
