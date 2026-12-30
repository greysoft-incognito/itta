<script setup lang="ts">
defineOptions({ name: 'TailorHomePage' });
import { computed } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppLogo from '@/components/ui/AppLogo.vue';
import TailorBell from '@/components/tailor/TailorBell.vue';
import TailorPushedBack from '@/components/tailor/TailorPushedBack.vue';
import TailorBidCard from '@/components/tailor/TailorBidCard.vue';
import TailorHeroTicks from '@/components/tailor/TailorHeroTicks.vue';
import TailorMilestoneBar from '@/components/tailor/TailorMilestoneBar.vue';
import TailorJobThumb from '@/components/tailor/TailorJobThumb.vue';
import TIcon, { type TIconName } from '@/components/tailor/icons/TIcon.vue';
import { tailorInboxApi, type TailorInboxItem } from '@/services/api/tailor-inbox';
import { ordersApi } from '@/services/api/orders';
import { sewPostsApi } from '@/services/api/sew-posts';
import { tailorPayoutsApi } from '@/services/api/tailor-payouts';
import { designsApi } from '@/services/api/designs';
import { catalogsApi } from '@/services/api/catalogs';
import TailorSetupChecklist from '@/components/tailor/TailorSetupChecklist.vue';
import { useAuthStore } from '@/stores/auth';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import {
  isDemoEmail,
  DEMO_TAILOR_BALANCE_AVAILABLE,
  DEMO_TAILOR_JOBS,
  DEMO_TAILOR_REQUESTS,
} from '@/utils/demo-account';
import type { Order, SewPost, Tailor } from '@/types/domain';

const router = useRouter();
const auth = useAuthStore();

// Bounded/incidental dashboard fetches (Pattern S): one bound `useRequest`
// each, all firing in parallel on mount. Paginated lists unwrap via a
// computed over `res.value?.data`; `preview` already returns a bare array.
const {
  data: inboxRes,
  loading: loadingInbox,
  send: reloadInbox,
} = useRequest(() => tailorInboxApi.list({ perPage: 20 }), { immediate: true });
const {
  data: jobsRes,
  loading: loadingJobs,
  send: reloadJobs,
} = useRequest(() => ordersApi.list({ status: 'active', perPage: 20 }), { immediate: true });
const {
  data: posts,
  loading: loadingPosts,
  send: reloadPosts,
} = useRequest(() => sewPostsApi.preview(3), {
  immediate: true,
  initialData: [] as SewPost[],
});
const { data: balance, send: reloadBalance } = useRequest(() => tailorPayoutsApi.balance(), {
  immediate: true,
});

// Setup-checklist inputs. Counts only — perPage 1 keeps these cheap; we just
// need to know whether the tailor has published anything at all.
const { data: myDesigns, send: reloadDesigns } = useRequest(
  () => designsApi.list({ providerId: auth.authUser?.id, perPage: 1 }),
  { immediate: true },
);
const { data: myCatalogs, send: reloadCatalogs } = useRequest(
  () => catalogsApi.list({ providerId: auth.authUser?.id, perPage: 1 }),
  { immediate: true },
);
const listingCount = computed(
  () => (myDesigns.value?.meta?.total ?? 0) + (myCatalogs.value?.meta?.total ?? 0),
);
const hasPayoutAccount = computed(() => Boolean(balance.value?.payoutAccount?.recipientSet));
const tailorProfile = computed(() => (auth.isTailor ? (auth.user as Tailor | null) : null));

// DEMO-ONLY: seed figures + lists for the screenshot account.
const isDemo = computed(() => isDemoEmail(auth.authUser?.email));

const inbox = computed<TailorInboxItem[]>(() => inboxRes.value?.data ?? []);
const jobs = computed<Order[]>(() =>
  isDemo.value ? DEMO_TAILOR_JOBS : (jobsRes.value?.data ?? []),
);
const newRequests = computed(() =>
  isDemo.value ? DEMO_TAILOR_REQUESTS : inbox.value.filter((i) => i.status === 'new'),
);
const earningsAvailable = computed(() =>
  isDemo.value ? DEMO_TAILOR_BALANCE_AVAILABLE : (balance.value?.available ?? 0),
);

// Console greeting, time-aware.
const hour = new Date().getHours();
const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
const firstName = computed(() => auth.user?.name?.split(' ')[0] ?? 'Tailor');

// Quick actions, one indigo icon system ("one spool of thread"), no
// per-tile candy colors. Home/Requests/Jobs/Listings/Profile live in the
// bottom nav, so this row is only the destinations the nav doesn't carry.
const QUICK_ACTIONS: { label: string; to: string; icon: TIconName }[] = [
  { label: 'Bid board', to: '/tailor/sew-posts', icon: 'megaphone' },
  { label: 'Buy fabric', to: '/marketplace', icon: 'bag' },
  { label: 'Payouts', to: '/tailor/payouts', icon: 'wallet' },
  { label: 'Reviews', to: '/tailor/reviews', icon: 'star' },
];

usePageRefresh(() =>
  Promise.all([
    reloadInbox(),
    reloadJobs(),
    reloadPosts(),
    reloadBalance(),
    reloadDesigns(),
    reloadCatalogs(),
  ]),
);
</script>

<template>
  <!-- ═══ Studio hero, white cutting table, stitch line-work, indigo tint ═══ -->
  <section class="relative overflow-hidden bg-white">
    <!-- Decor layer: soft radial indigo tint + dashed stitch curve + a
         measuring-tape tick strip along the hero's bottom edge. -->
    <div class="absolute inset-0 pointer-events-none" aria-hidden="true">
      <div
        class="absolute -top-16 -right-16 w-64 h-64 rounded-full"
        style="background: radial-gradient(circle, rgba(79, 70, 229, 0.07), transparent 70%)"
      />
      <svg class="absolute inset-0 w-full h-full" fill="none" preserveAspectRatio="none">
        <path
          d="M-20 150 C 90 120, 200 44, 440 78"
          stroke="#4F46E5"
          stroke-opacity="0.08"
          stroke-width="1.5"
          stroke-dasharray="6 8"
        />
      </svg>
      <TailorHeroTicks />
    </div>

    <div class="relative z-10 px-5 pb-8" style="padding-top: max(12px, env(safe-area-inset-top))">
      <!-- Utility row -->
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-1">
          <TailorPushedBack />
          <AppLogo tone="dark" :height="28" />
        </div>
        <div class="flex items-center gap-1">
          <RouterLink to="/search" class="tui-icon-btn" aria-label="Search">
            <TIcon name="search" :size="22" />
          </RouterLink>
          <TailorBell />
          <RouterLink to="/tailor/profile" class="ml-1" aria-label="Profile">
            <AppAvatar
              :src="auth.user?.avatarUrl"
              :name="auth.user?.name ?? 'Tailor'"
              size="sm"
              shape="circle"
              tone="tui"
            />
          </RouterLink>
        </div>
      </div>

      <!-- Greeting -->
      <h1 class="tui-display mt-6">{{ greeting }}, {{ firstName }}.</h1>

      <!-- Obsidian panel, THE money moment (one per screen, DS §3.2) -->
      <div class="tui-obsidian relative overflow-hidden p-5 mt-6">
        <svg
          class="absolute top-3 inset-x-0 w-full h-1 text-white/10"
          aria-hidden="true"
          fill="none"
        >
          <line x1="0" y1="2" x2="100%" y2="2" stroke="currentColor" stroke-dasharray="4 6" />
        </svg>
        <RouterLink to="/tailor/payouts" class="block hover:opacity-90 transition-opacity">
          <div class="flex items-center justify-between">
            <span class="tui-eyebrow">Available balance</span>
            <span class="w-8 h-8 grid place-items-center rounded-full bg-white/10 text-white/80">
              <TIcon name="chevron-right" :size="16" />
            </span>
          </div>
          <div class="text-2xl leading-8 font-bold tabular-nums mt-2">
            {{ formatNaira(earningsAvailable) }}
          </div>
        </RouterLink>
        <div class="mt-4 border-t border-white/10 flex items-center gap-6 -mb-3">
          <RouterLink
            to="/tailor/jobs"
            class="flex items-baseline gap-1.5 py-3 hover:opacity-90 transition-opacity"
          >
            <span class="text-sm leading-5 font-semibold tabular-nums">{{ jobs.length }}</span>
            <span class="tui-cap">active jobs</span>
          </RouterLink>
          <RouterLink
            to="/tailor/requests"
            class="flex items-baseline gap-1.5 py-3 hover:opacity-90 transition-opacity"
          >
            <span class="text-sm leading-5 font-semibold tabular-nums">{{
              newRequests.length
            }}</span>
            <span class="tui-cap">new requests</span>
          </RouterLink>
        </div>
      </div>
    </div>
  </section>

  <!-- ═══ Quick actions, 4-up indigo tile row ═══ -->
  <div class="grid grid-cols-4 gap-3 px-5 mt-2">
    <RouterLink
      v-for="a in QUICK_ACTIONS"
      :key="a.to"
      :to="a.to"
      class="flex flex-col items-center gap-2 group"
    >
      <span
        class="w-14 h-14 rounded-2xl bg-tui-accent/5 border border-tui-accent/10 grid place-items-center text-tui-accent transition-colors group-hover:bg-tui-accent/10"
      >
        <TIcon :name="a.icon" :size="24" />
      </span>
      <span class="tui-cap text-center">{{ a.label }}</span>
    </RouterLink>
  </div>

  <!-- Setup checklist. Sits above the feeds because an unfinished shop is
       the most useful thing a new tailor can act on; it removes itself once
       every step is done. -->
  <TailorSetupChecklist
    :tailor="tailorProfile"
    :has-payout-account="hasPayoutAccount"
    :listing-count="listingCount"
  />

  <!-- ═══ New requests ═══ -->
  <section v-if="loadingInbox || newRequests.length">
    <div class="flex items-baseline justify-between px-5 pt-8 pb-3">
      <h2 class="tui-h2 flex items-center gap-2">
        New requests
        <span v-if="newRequests.length" class="tui-chip tui-chip-accent"
          >{{ newRequests.length }} new</span
        >
      </h2>
      <RouterLink to="/tailor/requests" class="text-xs leading-4 font-semibold text-tui-accent"
        >View all</RouterLink
      >
    </div>
    <div class="px-5 space-y-3">
      <template v-if="loadingInbox && !newRequests.length">
        <div v-for="i in 2" :key="`rq-${i}`" class="tui-card">
          <div class="flex items-center gap-3">
            <div class="tui-skeleton w-9 h-9 rounded-full" />
            <div class="flex-1 space-y-2">
              <div class="tui-skeleton h-3 w-1/3" />
              <div class="tui-skeleton h-3 w-1/4" />
            </div>
            <div class="tui-skeleton h-4 w-14" />
          </div>
          <div class="tui-skeleton h-3 w-full mt-4" />
          <div class="tui-skeleton h-3 w-2/3 mt-2" />
        </div>
      </template>
      <template v-else>
        <RouterLink
          v-for="r in newRequests.slice(0, 2)"
          :key="r.id"
          :to="`/tailor/requests/${r.id}`"
          class="tui-card block hover:bg-tui-panel transition-colors"
        >
          <div class="flex items-center gap-3">
            <AppAvatar :initials="r.clientInitials" size="sm" shape="circle" tone="tui" />
            <div class="min-w-0 flex-1">
              <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
                {{ r.clientName }}
              </div>
              <div class="tui-cap">{{ formatTimeAgo(r.createdAt) }}</div>
            </div>
            <span class="text-sm leading-5 font-bold text-tui-ink tabular-nums">{{
              formatNaira(r.budget, { compact: true })
            }}</span>
          </div>
          <p class="tui-body mt-3 line-clamp-2">{{ r.designSummary }}</p>
        </RouterLink>
      </template>
    </div>
  </section>

  <!-- ═══ Active jobs ═══ -->
  <section>
    <div class="flex items-baseline justify-between px-5 pt-8 pb-3">
      <h2 class="tui-h2">Active jobs</h2>
      <RouterLink to="/tailor/jobs" class="text-xs leading-4 font-semibold text-tui-accent"
        >View all</RouterLink
      >
    </div>
    <div v-if="loadingJobs && !jobs.length" class="px-5 space-y-3">
      <div v-for="i in 3" :key="`js-${i}`" class="tui-card">
        <div class="flex items-center gap-3">
          <div class="tui-skeleton w-12 h-12 rounded-xl" />
          <div class="flex-1 space-y-2">
            <div class="tui-skeleton h-3 w-1/2" />
            <div class="tui-skeleton h-3 w-1/3" />
          </div>
          <div class="tui-skeleton h-4 w-16" />
        </div>
        <div class="tui-skeleton h-1 w-full mt-4 rounded-full" />
      </div>
    </div>
    <div v-else-if="!jobs.length" class="px-5">
      <div class="flex flex-col items-center text-center py-12">
        <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
          <TIcon name="scissors" :size="28" />
        </div>
        <h3 class="tui-h2 mt-4">No active jobs</h3>
        <p class="tui-body mt-1 max-w-[260px]">
          Accept a request or win a bid to start your next job.
        </p>
        <RouterLink to="/tailor/sew-posts" class="tui-btn tui-btn-ghost tui-btn-md mt-2"
          >Browse the bid board</RouterLink
        >
      </div>
    </div>
    <div v-else class="px-5 space-y-3">
      <article
        v-for="j in jobs.slice(0, 3)"
        :key="j.id"
        class="tui-card cursor-pointer hover:bg-tui-panel transition-colors"
        @click="router.push(`/tailor/jobs/${j.id}`)"
      >
        <div class="flex items-center gap-3">
          <TailorJobThumb :order="j" class="w-12 h-12 rounded-xl" />
          <div class="min-w-0 flex-1">
            <div class="text-sm leading-5 font-semibold text-tui-ink truncate">{{ j.title }}</div>
            <div class="tui-cap tabular-nums">
              {{ j.fashionId }} · started {{ formatTimeAgo(j.startedAt) }}
            </div>
          </div>
          <span class="text-sm leading-5 font-bold text-tui-ink tabular-nums">{{
            formatNaira(j.price, { compact: true })
          }}</span>
        </div>
        <TailorMilestoneBar :order="j" class="mt-4" />
      </article>
    </div>
  </section>

  <!-- ═══ Open for bids ═══ -->
  <section v-if="loadingPosts || posts?.length" class="pb-8">
    <div class="flex items-baseline justify-between px-5 pt-8 pb-3">
      <h2 class="tui-h2">Open for bids</h2>
      <RouterLink to="/tailor/sew-posts" class="text-xs leading-4 font-semibold text-tui-accent"
        >View all</RouterLink
      >
    </div>
    <div v-if="loadingPosts && !posts?.length" class="px-5 space-y-3">
      <div v-for="i in 3" :key="`ps-${i}`" class="tui-card">
        <div class="flex items-center justify-between">
          <div class="tui-skeleton h-3 w-1/3" />
          <div class="tui-skeleton h-5 w-16 rounded-full" />
        </div>
        <div class="tui-skeleton h-3 w-full mt-4" />
        <div class="tui-skeleton h-3 w-1/2 mt-2" />
      </div>
    </div>
    <!-- Same TailorBidCard as the bid board, one tap away, one anatomy. -->
    <div v-else class="px-5 space-y-3">
      <TailorBidCard
        v-for="p in posts"
        :key="p.id"
        :post="p"
        @click="router.push(`/tailor/sew-posts/${p.id}`)"
      />
    </div>
  </section>
</template>
