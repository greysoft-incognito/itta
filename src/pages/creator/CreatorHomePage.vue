<script setup lang="ts">
defineOptions({ name: 'CreatorHomePage' });
import { computed } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppLogo from '@/components/ui/AppLogo.vue';
import HeroShell from '@/components/layout/HeroShell.vue';
import HomeGamificationCard from '@/components/gamification/HomeGamificationCard.vue';
import MilestoneTracker from '@/components/domain/MilestoneTracker.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import { creatorInboxApi, type CreatorInboxItem } from '@/services/api/creator-inbox';
import { ordersApi } from '@/services/api/orders';
import { sewPostsApi } from '@/services/api/sew-posts';
import { notificationsApi } from '@/services/api/notifications';
import { creatorPayoutsApi } from '@/services/api/creator-payouts';
import { useAuthStore } from '@/stores/auth';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { Order, SewPost } from '@/types/domain';

const router = useRouter();
const auth = useAuthStore();

// Bounded/incidental dashboard fetches (Pattern S): one bound `useRequest` each,
// all firing in parallel on mount. The paginated lists are unwrapped via a
// computed over `res.value?.data`; `preview` already returns a bare array.
const { data: inboxRes, loading: loadingInbox } = useRequest(
  () => creatorInboxApi.list({ perPage: 20 }),
  { immediate: true },
);
const { data: jobsRes, loading: loadingJobs } = useRequest(
  () => ordersApi.list({ status: 'active', perPage: 20 }),
  { immediate: true },
);
const { data: posts, loading: loadingPosts } = useRequest(() => sewPostsApi.preview(3), {
  immediate: true,
  initialData: [] as SewPost[],
});
const { data: unreadRes } = useRequest(() => notificationsApi.unreadCount(), {
  immediate: true,
});
const { data: balance } = useRequest(() => creatorPayoutsApi.balance(), { immediate: true });

const inbox = computed<CreatorInboxItem[]>(() => inboxRes.value?.data ?? []);
const jobs = computed<Order[]>(() => jobsRes.value?.data ?? []);
const unread = computed(() => unreadRes.value?.unread ?? 0);
const loading = computed(() => loadingInbox.value || loadingJobs.value || loadingPosts.value);

const newRequests = computed(() => inbox.value.filter((i) => i.status === 'new'));
const earningsAvailable = computed(() => balance.value?.available ?? 0);
const completedThisMonth = computed(() => 12);
</script>

<template>
  <!-- Hero (sticky scroll-fade header via HeroShell) -->
  <HeroShell :show-back="false" decor-tone="mixed">
    <template #leading="{ dark }">
      <AppLogo :tone="dark ? 'dark' : 'light'" :height="32" />
    </template>
    <template #action="{ dark }">
      <RouterLink
        to="/search"
        :class="[
          'w-9 h-9 rounded-full grid place-items-center transition-colors',
          dark ? 'bg-navy-1/10' : 'bg-white/10',
        ]"
        aria-label="Search"
      >
        <svg
          viewBox="0 0 24 24"
          :class="['w-4 h-4 fill-none', dark ? 'stroke-navy-1' : 'stroke-white']"
          stroke-width="2"
          stroke-linecap="round"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </RouterLink>
      <RouterLink
        to="/creator/notifications"
        :class="[
          'relative w-9 h-9 rounded-full grid place-items-center transition-colors',
          dark ? 'bg-navy-1/10' : 'bg-white/10',
        ]"
        aria-label="Notifications"
      >
        <svg
          viewBox="0 0 24 24"
          :class="['w-4 h-4 fill-none', dark ? 'stroke-navy-1' : 'stroke-white']"
          stroke-width="2"
          stroke-linecap="round"
        >
          <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 01-3.46 0" />
        </svg>
        <span
          v-if="unread > 0"
          class="absolute top-1 right-1 w-2 h-2 rounded-full bg-coral border-2 border-white"
        />
      </RouterLink>
      <RouterLink
        to="/creator/profile"
        class="w-9 h-9 rounded-full bg-gold grid place-items-center"
        aria-label="Profile"
      >
        <span class="text-[11px] font-extrabold text-navy-1 font-display">
          {{
            (auth.user?.name ?? 'F')
              .split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()
          }}
        </span>
      </RouterLink>
    </template>

    <div>
      <div class="text-xs text-white/60">Welcome back,</div>
      <div class="font-display text-2xl font-extrabold mt-0.5">
        {{ auth.user?.name?.split(' ')[0] ?? 'Creator' }}
      </div>
    </div>

    <!-- Gamification moment (one tile, no carousel) -->
    <div class="mt-4">
      <HomeGamificationCard tone="dark" />
    </div>

    <!-- Earnings strip -->
    <div class="grid grid-cols-3 gap-2.5 mt-5">
      <div class="bg-white/[0.07] border border-white/10 rounded-xl px-3 py-2.5 text-center">
        <div class="text-base font-extrabold font-display">{{ jobs.length }}</div>
        <div class="text-[9px] text-white/40 font-semibold tracking-wider">ACTIVE</div>
      </div>
      <div class="bg-white/[0.07] border border-white/10 rounded-xl px-3 py-2.5 text-center">
        <div class="text-base font-extrabold font-display">{{ completedThisMonth }}</div>
        <div class="text-[9px] text-white/40 font-semibold tracking-wider">THIS MONTH</div>
      </div>
      <RouterLink
        to="/creator/payouts"
        class="bg-gold/15 border border-gold/30 rounded-xl px-3 py-2.5 text-center hover:bg-gold/20 transition-colors"
      >
        <div class="text-base font-extrabold font-display text-gold">
          {{ formatNaira(earningsAvailable, { compact: true }) }}
        </div>
        <div class="text-[9px] text-gold/70 font-semibold tracking-wider">PAYABLE</div>
      </RouterLink>
    </div>
  </HeroShell>

  <!-- Quick actions, full-bleed 2-col grid with shared hairlines -->
  <div class="grid grid-cols-2 bg-white border-b border-line/50 divide-x divide-y divide-line/50">
    <RouterLink
      to="/creator/sew-posts"
      class="px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-10 h-10 rounded-[14px] bg-gold-light grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-gold-dark fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">Browse posts</div>
        <div class="text-[11px] text-ink-3">Place bids</div>
      </div>
    </RouterLink>
    <RouterLink
      to="/marketplace"
      class="px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-10 h-10 rounded-[14px] bg-coral-light grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-coral fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 01-8 0" />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">Buy fabric</div>
        <div class="text-[11px] text-ink-3">For your jobs</div>
      </div>
    </RouterLink>
    <RouterLink
      to="/creator/listings"
      class="px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-10 h-10 rounded-[14px] bg-teal-light grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-teal fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M3 3h7v7H3z" />
          <path d="M14 3h7v7h-7z" />
          <path d="M14 14h7v7h-7z" />
          <path d="M3 14h7v7H3z" />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">My listings</div>
        <div class="text-[11px] text-ink-3">Catalogs &amp; designs</div>
      </div>
    </RouterLink>
    <RouterLink
      to="/search"
      class="px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-10 h-10 rounded-[14px] bg-warm grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-navy-1 fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">Discover</div>
        <div class="text-[11px] text-ink-3">Creators &amp; designs</div>
      </div>
    </RouterLink>
    <RouterLink
      to="/creator/reviews"
      class="px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-10 h-10 rounded-[14px] bg-gold-light grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-gold-dark fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polygon
            points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
          />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">Reviews</div>
        <div class="text-[11px] text-ink-3">Reply to customers</div>
      </div>
    </RouterLink>
    <RouterLink
      to="/creator/profile"
      class="px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-10 h-10 rounded-[14px] bg-navy-1/10 grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-navy-1 fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">My profile</div>
        <div class="text-[11px] text-ink-3">Edit &amp; preview</div>
      </div>
    </RouterLink>
  </div>

  <!-- New requests, edge-to-edge rows -->
  <div v-if="newRequests.length" class="mt-5">
    <div class="itta-section">
      <h2 class="itta-section-title">
        New requests
        <span
          class="ml-1.5 text-[10px] font-extrabold bg-coral text-white px-1.5 py-0.5 rounded-md tracking-wider"
          >{{ newRequests.length }} NEW</span
        >
      </h2>
      <RouterLink to="/creator/requests" class="itta-section-link">View all ›</RouterLink>
    </div>
    <div>
      <RouterLink
        v-for="r in newRequests.slice(0, 2)"
        :key="r.id"
        :to="`/creator/requests/${r.id}`"
        class="block bg-white border-b border-line/50 px-5 py-3.5 hover:bg-warm/40 transition-colors"
      >
        <header class="flex items-center gap-2.5 mb-2">
          <AppAvatar :initials="r.clientInitials" size="sm" tone="warm" />
          <div class="min-w-0 flex-1">
            <div class="text-sm font-bold text-ink-1 truncate">{{ r.clientName }}</div>
            <div class="text-[10px] text-ink-3">{{ formatTimeAgo(r.createdAt) }}</div>
          </div>
          <span class="text-sm font-extrabold font-display text-navy-1">{{
            formatNaira(r.budget, { compact: true })
          }}</span>
        </header>
        <p class="text-[12px] text-ink-2 leading-relaxed line-clamp-2">{{ r.designSummary }}</p>
      </RouterLink>
    </div>
  </div>

  <!-- Active jobs, edge-to-edge rows -->
  <div class="mt-5">
    <div class="itta-section">
      <h2 class="itta-section-title">Active jobs</h2>
      <RouterLink to="/creator/jobs" class="itta-section-link">View all ›</RouterLink>
    </div>
    <div v-if="loadingJobs && !jobs.length">
      <article v-for="i in 3" :key="`js-${i}`" class="bg-white border-b border-line/50 px-5 py-3.5">
        <header class="flex items-center gap-3 mb-3">
          <AppSkeleton w="w-10" h="h-10" rounded="md" />
          <div class="flex-1">
            <AppSkeleton w="w-1/2" h="h-3" />
            <AppSkeleton w="w-1/3" h="h-2.5" class="mt-1" />
          </div>
          <AppSkeleton w="w-16" h="h-4" />
        </header>
        <div class="flex gap-1.5">
          <AppSkeleton v-for="d in 5" :key="d" w="w-full" h="h-2" rounded="sm" />
        </div>
      </article>
    </div>
    <div v-else-if="!jobs.length" class="text-center text-ink-3 text-sm py-6">No active jobs.</div>
    <div v-else>
      <article
        v-for="j in jobs.slice(0, 3)"
        :key="j.id"
        class="bg-white border-b border-line/50 px-5 py-3.5 cursor-pointer hover:bg-warm/40 transition-colors"
        @click="router.push(`/creator/jobs/${j.id}`)"
      >
        <header class="flex items-center gap-3 mb-3">
          <AppAvatar
            :name="j.creatorName"
            :initials="j.creatorAvatarInitials"
            size="md"
            tone="navy"
          />
          <div class="min-w-0 flex-1">
            <div class="text-sm font-bold text-ink-1 truncate">{{ j.title }}</div>
            <div class="text-[11px] text-ink-3 mt-0.5">{{ j.fashionId }} · {{ j.creatorName }}</div>
          </div>
          <span class="text-sm font-extrabold font-display text-navy-1">{{
            formatNaira(j.price, { compact: true })
          }}</span>
        </header>
        <MilestoneTracker :milestones="j.milestones" :current-stage="j.currentStage" compact />
      </article>
    </div>
  </div>

  <!-- Public sew posts to bid on, edge-to-edge rows -->
  <div class="mt-5 pb-6">
    <div class="itta-section">
      <h2 class="itta-section-title">Bid on public posts</h2>
      <RouterLink to="/creator/sew-posts" class="itta-section-link">View all ›</RouterLink>
    </div>
    <div v-if="loadingPosts && !posts?.length">
      <SewPostCardSkeleton v-for="i in 3" :key="`ps-${i}`" variant="flat" />
    </div>
    <div v-else>
      <RouterLink
        v-for="p in posts"
        :key="p.id"
        :to="`/creator/sew-posts/${p.id}`"
        class="block bg-white border-b border-line/50 px-5 py-3.5 hover:bg-warm/40 transition-colors"
      >
        <header class="flex items-center justify-between mb-1.5">
          <div class="text-sm font-bold text-ink-1 truncate">{{ p.clientName }}</div>
          <span
            :class="[
              'text-[8.5px] font-extrabold px-2 py-0.5 rounded-md tracking-wider',
              p.budget.kind === 'open' ? 'bg-teal-light text-teal' : 'bg-gold-light text-gold-dark',
            ]"
          >
            {{
              p.budget.kind === 'open'
                ? 'OPEN BID'
                : formatNaira(p.budget.amount ?? 0, { compact: true })
            }}
          </span>
        </header>
        <p class="text-[12px] text-ink-2 leading-relaxed line-clamp-2">{{ p.body }}</p>
        <div class="text-[10px] text-ink-3 mt-1.5">
          {{ p.bidCount }} bids · {{ formatTimeAgo(p.createdAt) }}
        </div>
      </RouterLink>
    </div>
  </div>
</template>
