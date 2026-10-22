<script setup lang="ts">
// Tailor profile, "the studio front desk": identity, reputation numbers,
// money, and the four working queues. Editable profile fields + sign-out
// live in /settings/profile and /settings.
defineOptions({ name: 'TailorProfileEditorPage' });
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import TailorBell from '@/components/tailor/TailorBell.vue';
import TailorPushedBack from '@/components/tailor/TailorPushedBack.vue';
import TIcon, { type TIconName } from '@/components/tailor/icons/TIcon.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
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
// filter maps to the owning USER id, so use the auth user's id, NOT the profile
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
  // Mid account-switch `me` can briefly hold the OTHER profile's shape
  // (no rating field), guard or .toFixed() crashes the render.
  if (!me.value || typeof me.value.rating !== 'number') return 0;
  const score = me.value.reliabilityScore;
  return score == null ? me.value.rating : effectiveRating(me.value.rating, score);
});

// Shared tone names (teal/gold/coral/navy) → tui status colors.
const TONE_TEXT: Record<string, string> = {
  teal: 'text-tui-ok',
  gold: 'text-tui-warn',
  coral: 'text-tui-err',
  navy: 'text-tui-ink',
};
const TONE_CHIP: Record<string, string> = {
  teal: 'tui-chip-ok',
  gold: 'tui-chip-warn',
  coral: 'tui-chip-err',
  navy: 'tui-chip-neutral',
};

// Earnings, read from tailorPayoutsApi.balance() so the panel, the home
// Obsidian card and the payouts page all show the same numbers.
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

// The four working queues, one indigo icon system, no candy colors.
const QUEUES = computed<
  { label: string; value: string; sub?: string; to: string; icon: TIconName }[]
>(() => [
  {
    label: 'Rating',
    value: effRating.value.toFixed(1),
    sub: `${me.value?.reviewCount ?? 0} reviews`,
    to: '/tailor/reviews',
    icon: 'star',
  },
  { label: 'Active jobs', value: String(activeJobs.value), to: '/tailor/jobs', icon: 'scissors' },
  {
    label: 'New requests',
    value: String(newRequests.value),
    to: '/tailor/requests',
    icon: 'inbox',
  },
  {
    label: 'Listings',
    value: String(designCount.value),
    sub: `${catalogCount.value} catalog${catalogCount.value === 1 ? '' : 's'}`,
    to: '/tailor/listings',
    icon: 'hanger',
  },
]);
</script>

<template>
  <template v-if="me">
    <!-- ═══ Studio hero, identity + trust numbers ═══ -->
    <section class="relative overflow-hidden bg-white">
      <div class="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div
          class="absolute -top-16 -right-16 w-64 h-64 rounded-full"
          style="background: radial-gradient(circle, rgba(79, 70, 229, 0.07), transparent 70%)"
        />
        <svg class="absolute inset-0 w-full h-full" fill="none" preserveAspectRatio="none">
          <path
            d="M-20 130 C 90 100, 210 40, 440 66"
            stroke="#4F46E5"
            stroke-opacity="0.08"
            stroke-width="1.5"
            stroke-dasharray="6 8"
          />
        </svg>
      </div>

      <div class="relative z-10 px-5 pb-6" style="padding-top: max(12px, env(safe-area-inset-top))">
        <!-- Header row: page title left, utility icons right -->
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-1 min-w-0">
            <TailorPushedBack />
            <h1 class="tui-display">Profile</h1>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <TailorBell />
            <RouterLink to="/settings" class="tui-icon-btn" aria-label="Settings">
              <TIcon name="gear" :size="22" />
            </RouterLink>
          </div>
        </div>

        <!-- Identity -->
        <div class="flex items-center gap-4 mt-6">
          <AppAvatar :src="me.avatarUrl" :name="me.name" size="lg" shape="circle" tone="tui" />
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2 min-w-0">
              <h2 class="tui-h1 truncate">{{ me.name }}</h2>
              <VerifiedBadge :kyc="auth.kyc" :size="16" />
              <AccountSwitcher tone="dark" :size="14" />
              <span v-if="me.proSubscriber" class="tui-chip tui-chip-accent shrink-0">Pro</span>
            </div>
            <div class="flex items-center gap-3 mt-1 min-w-0">
              <span class="tui-cap inline-flex items-center gap-1 truncate">
                <TIcon name="map-pin" :size="12" />
                {{ me.location ?? 'Nigeria' }}
              </span>
              <span class="tui-eyebrow tabular-nums shrink-0">{{ me.fashionId }}</span>
            </div>
          </div>
        </div>

        <!-- Trust numbers -->
        <div class="tui-panel-card grid grid-cols-3 divide-x divide-tui-line !p-0 mt-6">
          <div class="p-3 text-center">
            <div class="tui-sub font-semibold tabular-nums">{{ followerCount }}</div>
            <div class="tui-cap">Followers</div>
          </div>
          <div class="p-3 text-center">
            <div class="tui-sub font-semibold tabular-nums">{{ followingCount }}</div>
            <div class="tui-cap">Following</div>
          </div>
          <div v-if="reliability" class="p-3 text-center">
            <div
              :class="[
                'text-base leading-[22px] font-semibold tabular-nums',
                TONE_TEXT[reliability.tone] ?? 'text-tui-ink',
              ]"
            >
              {{ reliability.score }}%
            </div>
            <div class="tui-cap">On-time</div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══ Money, one card: stat grid + payouts action row ═══ -->
    <section class="px-5">
      <div class="tui-card !p-0 overflow-hidden">
        <div class="grid grid-cols-3 divide-x divide-tui-line">
          <div class="p-4">
            <div class="tui-eyebrow">Payable</div>
            <div class="text-base leading-[22px] font-bold text-tui-ink tabular-nums mt-1">
              {{ formatNaira(earningsAvailable, { compact: true }) }}
            </div>
          </div>
          <div class="p-4">
            <div class="tui-eyebrow">Clearing</div>
            <div class="text-base leading-[22px] font-bold text-tui-warn tabular-nums mt-1">
              {{ formatNaira(earningsClearing, { compact: true }) }}
            </div>
          </div>
          <div class="p-4">
            <div class="tui-eyebrow">Lifetime</div>
            <div class="text-base leading-[22px] font-bold text-tui-ink tabular-nums mt-1">
              {{ formatNaira(earningsLifetime, { compact: true }) }}
            </div>
          </div>
        </div>
        <RouterLink
          to="/tailor/payouts"
          class="flex items-center gap-3 px-4 py-3 border-t border-tui-line hover:bg-tui-panel transition-colors"
        >
          <span
            class="w-8 h-8 rounded-lg bg-tui-accent/5 grid place-items-center text-tui-accent shrink-0"
          >
            <TIcon name="wallet" :size="16" />
          </span>
          <span class="text-sm leading-5 font-semibold text-tui-ink flex-1">
            Withdraw earnings to your bank
          </span>
          <TIcon name="chevron-right" :size="16" class="text-tui-mute shrink-0" />
        </RouterLink>
      </div>
    </section>

    <!-- ═══ The four queues, 2×2 quadrant ═══ -->
    <section class="px-5 mt-6">
      <div class="tui-card !p-0 overflow-hidden grid grid-cols-2">
        <RouterLink
          v-for="(q, i) in QUEUES"
          :key="q.to"
          :to="q.to"
          :class="[
            'flex items-center gap-3 p-4 hover:bg-tui-panel transition-colors',
            i % 2 === 1 && 'border-l border-tui-line',
            i > 1 && 'border-t border-tui-line',
          ]"
        >
          <span
            class="w-9 h-9 rounded-xl bg-tui-accent/5 grid place-items-center text-tui-accent shrink-0"
          >
            <TIcon :name="q.icon" :size="18" />
          </span>
          <span class="flex flex-col min-w-0">
            <span class="tui-cap truncate">{{ q.label }}</span>
            <span class="tui-h1 tabular-nums">{{ q.value }}</span>
            <span v-if="q.sub" class="tui-cap tabular-nums truncate">{{ q.sub }}</span>
          </span>
        </RouterLink>
      </div>
    </section>

    <!-- ═══ Visibility ═══ -->
    <section v-if="visibility" class="px-5 mt-6">
      <div class="tui-card">
        <header class="flex items-center justify-between">
          <span class="tui-eyebrow">Visibility</span>
          <span :class="['tui-chip', TONE_CHIP[visibility.tone] ?? 'tui-chip-neutral']">
            {{ visibility.label }}
          </span>
        </header>
        <div class="h-1.5 mt-3 bg-tui-panel rounded-full overflow-hidden">
          <div
            class="h-full rounded-full bg-tui-accent transition-[width] duration-500 ease-out"
            :style="{ width: `${Math.round(visibility.score * 100)}%` }"
          />
        </div>
        <p class="tui-cap mt-2">{{ visibilityAdvice }}</p>
      </div>
    </section>

    <!-- ═══ Portfolio, what clients see first on the public profile ═══ -->
    <section class="px-5 mt-6">
      <RouterLink
        to="/tailor/portfolio"
        class="tui-card flex items-center gap-3 hover:bg-tui-panel transition-colors"
      >
        <TIcon name="grid" :size="20" class="text-tui-accent" />
        <div class="flex-1 min-w-0">
          <div class="text-sm leading-5 font-semibold text-tui-ink">Portfolio</div>
          <div class="tui-cap">Add and arrange the pieces on your public profile</div>
        </div>
        <TIcon name="chevron-right" :size="16" class="text-tui-mute" />
      </RouterLink>
    </section>

    <!-- ═══ Rewards (gamification keeps its own badge/coin identity) ═══ -->
    <section v-if="game.tierDef" class="px-5 mt-6 pb-10">
      <RouterLink to="/rewards" class="tui-card block hover:bg-tui-panel transition-colors">
        <header class="flex items-center gap-3">
          <TierBadge :tier="game.tierDef" size="sm" />
          <div class="flex-1 min-w-0">
            <div class="text-sm leading-5 font-semibold text-tui-ink">
              Rewards · {{ game.tierDef.label }}
            </div>
            <div v-if="game.tierProgressInfo?.next" class="tui-cap mt-0.5 tabular-nums">
              {{ game.tierProgressInfo.xpPct }}% to {{ game.tierProgressInfo.next.label }}
            </div>
            <div v-else class="text-xs leading-4 font-semibold text-tui-ok mt-0.5">Max tier</div>
          </div>
          <CoinChip size="md" />
        </header>
        <div class="h-1 mt-3 bg-tui-panel rounded-full overflow-hidden">
          <div
            class="h-full rounded-full bg-tui-accent transition-[width] duration-500 ease-out"
            :style="{ width: `${game.tierProgressInfo?.xpPct ?? 100}%` }"
          />
        </div>
      </RouterLink>
    </section>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center">
    <p class="tui-body">Not signed in.</p>
  </main>
</template>
