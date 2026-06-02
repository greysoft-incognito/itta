<script setup lang="ts">
// Fashioner profile as a stat-first dashboard. Surfaces earnings, performance, active work,
// rewards. Editable profile fields + sign-out moved to /settings/profile and /settings.
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import TierBadge from '@/components/gamification/TierBadge.vue';
import CoinChip from '@/components/gamification/CoinChip.vue';
import { ordersApi } from '@/services/api/orders';
import { fashionerInboxApi, type FashionerInboxItem } from '@/services/api/fashioner-inbox';
import { fashionersApi } from '@/services/api/fashioners';
import { mockDesigns } from '@/data/mock';
import { reliabilityLabel, effectiveRating } from '@/utils/deadline';
import { discoveryScore, discoveryInputFor, visibilityTier } from '@/utils/discovery';
import { useAuthStore } from '@/stores/auth';
import { useWishlistStore } from '@/stores/wishlist';
import { useGamificationStore } from '@/stores/gamification';
import { formatNaira } from '@/utils/format';
import type { Fashioner, Order, Review } from '@/types/domain';

const auth = useAuthStore();
const wishlist = useWishlistStore();
const game = useGamificationStore();

const me = computed(() => auth.user as Fashioner | null);

const jobs = ref<Order[]>([]);
const inbox = ref<FashionerInboxItem[]>([]);
const reviews = ref<Review[]>([]);

onMounted(async () => {
  if (!me.value) return;
  const [orders, inboxList, revs] = await Promise.all([
    ordersApi.list(),
    fashionerInboxApi.list(),
    fashionersApi.reviews(me.value.id),
  ]);
  jobs.value = orders.filter((o) => o.status === 'active');
  inbox.value = inboxList;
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

// Earnings (mirrors FashionerHomePage — server should own this; see BACKEND_TODO.md).
const earningsThisMonth = computed(() => jobs.value.reduce((sum, o) => sum + o.price, 0));
const earningsLifetime = computed(() => earningsThisMonth.value + 412_000);

// Active work
const activeJobs = computed(() => jobs.value.length);
const newRequests = computed(() => inbox.value.filter((i) => i.status === 'new').length);
const catalogCount = computed(() => me.value?.catalogs?.length ?? 0);
const designCount = computed(
  () => (me.value ? mockDesigns.filter((d) => d.fashionerId === me.value!.id).length : 0),
);

// Follow stats
const followerCount = computed(() => me.value?.followerCount ?? 0);
const followingCount = computed(() => wishlist.followingCount);

// Visibility — composite discovery score → tier label + concrete advice.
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
  return 'Stay active — recent completed jobs boost reach.';
});
</script>

<template>
  <template v-if="me">
    <HeroShell title="You" back-fallback="/fashioner">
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

      <div class="flex items-center gap-3.5">
        <AppAvatar :name="me.name" size="lg" tone="gold" />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <span class="font-display text-xl truncate">{{ me.name }}</span>
            <span
              v-if="me.proSubscriber"
              class="text-[8px] font-extrabold bg-gold text-navy-1 px-1.5 py-0.5 rounded-md tracking-wider"
              >PRO</span
            >
          </div>
          <div class="text-[11px] text-white/55 flex items-center gap-1.5 mt-0.5">
            <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-gold fill-none" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            {{ me.location ?? 'Nigeria' }}
          </div>
          <div class="text-[10px] text-gold/80 font-bold tracking-wider mt-1">{{ me.fashionId }}</div>
        </div>
        <TierBadge v-if="game.tierDef" :tier="game.tierDef" size="md" />
      </div>

      <!-- Followers / Following / Reliability strip -->
      <div class="mt-4 grid grid-cols-3 bg-white/[0.06] border border-white/10 rounded-xl p-3">
        <div class="text-center">
          <div class="text-base font-extrabold font-display">{{ followerCount }}</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">FOLLOWERS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-extrabold font-display">{{ followingCount }}</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">FOLLOWING</div>
        </div>
        <div v-if="reliability" class="text-center border-l border-white/10">
          <div
            class="text-base font-extrabold font-display"
            :class="{
              'text-teal-light': reliability.tone === 'teal',
              'text-gold': reliability.tone === 'gold',
              'text-coral': reliability.tone === 'coral',
            }"
          >
            {{ reliability.score }}<span class="text-xs text-white/55">%</span>
          </div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">ON-TIME</div>
        </div>
      </div>
    </HeroShell>

    <!-- Earnings strip -->
    <section class="px-5 -mt-3 relative z-10 grid grid-cols-2 gap-2.5">
      <div class="bg-white border border-line rounded-card px-3.5 py-3.5 shadow-card">
        <div class="text-[10px] text-ink-3 font-bold tracking-wider uppercase">This month</div>
        <div class="font-display text-xl font-extrabold text-navy-1 mt-1">
          {{ formatNaira(earningsThisMonth, { compact: true }) }}
        </div>
      </div>
      <div class="bg-gold-light border border-gold/30 rounded-card px-3.5 py-3.5 shadow-card">
        <div class="text-[10px] text-gold-dark font-bold tracking-wider uppercase">Lifetime</div>
        <div class="font-display text-xl font-extrabold text-gold-dark mt-1">
          {{ formatNaira(earningsLifetime, { compact: true }) }}
        </div>
      </div>
    </section>

    <!-- Performance grid -->
    <section class="px-5 mt-3 grid grid-cols-2 gap-2.5">
      <RouterLink to="/fashioner/reviews" class="dash-tile">
        <span class="dash-icon bg-gold-light">
          <svg viewBox="0 0 24 24" class="w-4 h-4 fill-gold-dark" aria-hidden="true">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
          </svg>
        </span>
        <div class="dash-text">
          <span class="dash-label">Rating</span>
          <span class="dash-value">{{ effRating.toFixed(1) }}</span>
          <span class="text-[10px] text-ink-3">{{ me.reviewCount }} reviews</span>
        </div>
      </RouterLink>

      <RouterLink to="/fashioner/jobs" class="dash-tile">
        <span class="dash-icon bg-teal-light">
          <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-teal fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
          </svg>
        </span>
        <div class="dash-text">
          <span class="dash-label">Active jobs</span>
          <span class="dash-value">{{ activeJobs }}</span>
        </div>
      </RouterLink>

      <RouterLink to="/fashioner/requests" class="dash-tile">
        <span class="dash-icon bg-coral-light">
          <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-coral fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
            <path d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z" />
          </svg>
        </span>
        <div class="dash-text">
          <span class="dash-label">New requests</span>
          <span class="dash-value">{{ newRequests }}</span>
        </div>
      </RouterLink>

      <RouterLink to="/fashioner/listings" class="dash-tile">
        <span class="dash-icon bg-warm">
          <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round">
            <path d="M3 3h7v7H3z" />
            <path d="M14 3h7v7h-7z" />
            <path d="M14 14h7v7h-7z" />
            <path d="M3 14h7v7H3z" />
          </svg>
        </span>
        <div class="dash-text">
          <span class="dash-label">Listings</span>
          <span class="dash-value">{{ designCount }}</span>
          <span class="text-[10px] text-ink-3">{{ catalogCount }} catalog{{ catalogCount === 1 ? '' : 's' }}</span>
        </div>
      </RouterLink>
    </section>

    <!-- Visibility card -->
    <section v-if="visibility" class="mx-5 mt-4 bg-white border border-line rounded-card p-4 shadow-card">
      <header class="flex items-center justify-between mb-2">
        <div class="text-[10px] font-bold text-ink-3 tracking-wider">VISIBILITY</div>
        <span
          :class="[
            'text-[10px] font-extrabold px-2 py-1 rounded-md tracking-wider',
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

    <!-- Rewards card -->
    <RouterLink
      v-if="game.tierDef"
      to="/rewards"
      class="mx-5 mt-4 block bg-white border border-line rounded-card p-4 shadow-card hover:border-gold transition-colors"
    >
      <header class="flex items-center gap-3">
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

    <!-- Quick links -->
    <section class="px-5 mt-4 pb-10 grid grid-cols-3 gap-2">
      <RouterLink to="/fashioner/reviews" class="quick-link">
        <svg viewBox="0 0 24 24" class="w-4 h-4 fill-gold-dark" aria-hidden="true">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
        </svg>
        <span>Reviews</span>
      </RouterLink>
      <RouterLink to="/fashioner/notifications" class="quick-link">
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

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Not signed in.</main>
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
