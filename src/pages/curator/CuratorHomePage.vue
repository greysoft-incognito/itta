<script setup lang="ts">
// Curator dashboard. Stats strip + recent submissions + quick links. Clean
// admin-flavour layout, no hero gradient, just panel chrome on warm bg.
defineOptions({ name: 'CuratorHomePage' });
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import AppLogo from '@/components/ui/AppLogo.vue';
import { curatorApi } from '@/services/api/curator';
import { useAuthStore } from '@/stores/auth';
import { formatTimeAgo } from '@/utils/format';
import type { Curator, CuratorSubmission } from '@/types/domain';

const auth = useAuthStore();
const me = computed(() => auth.user as Curator | null);

const { data: stats, send: reloadStats } = useRequest(() => curatorApi.stats(), {
  immediate: true,
});
const { data: recentRes, send: reloadRecent } = useRequest(
  () => curatorApi.listSubmissions({ perPage: 5 }),
  {
    immediate: true,
  },
);
const recent = computed<CuratorSubmission[]>(() => recentRes.value?.data ?? []);

function statusTone(s: CuratorSubmission['status']): string {
  if (s === 'approved') return 'bg-teal-light text-teal';
  if (s === 'rejected') return 'bg-coral-light text-coral';
  return 'bg-gold-light text-gold-dark';
}

usePageRefresh(() => Promise.all([reloadStats(), reloadRecent()]));
</script>

<template>
  <!-- Header -->
  <header
    class="px-5 pb-3 flex items-center justify-between bg-white border-b border-line"
    style="padding-top: max(0.875rem, env(safe-area-inset-top))"
  >
    <div class="flex items-center gap-2">
      <AppLogo tone="dark" :height="28" />
      <span class="text-[9px] font-bold tracking-[0.2em] text-ink-3 bg-warm px-1.5 py-0.5 rounded"
        >CURATOR</span
      >
    </div>
    <RouterLink
      to="/settings"
      class="w-9 h-9 grid place-items-center rounded-full bg-warm hover:bg-gold-light transition-colors"
      aria-label="Settings"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-navy-1 fill-none"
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
  </header>

  <!-- Welcome -->
  <section class="px-5 py-4 bg-warm/40 border-b border-line/50">
    <div class="text-xs text-ink-3">Welcome back,</div>
    <div class="font-display text-2xl font-bold text-navy-1 mt-0.5">
      {{ me?.name ?? 'Curator' }}
    </div>
    <p class="text-[12px] text-ink-2 mt-1 leading-relaxed">
      Submit a design, tag its category, attribute the designer. Each submission goes through a
      moderator before it lands on the public feed.
    </p>
  </section>

  <!-- Stats strip, full-bleed 4-col -->
  <section class="grid grid-cols-4 bg-white border-b border-line/50 divide-x divide-line/50">
    <div class="px-3 py-4 text-center">
      <div class="font-display text-xl font-bold text-navy-1">
        {{ stats?.totalSubmissions ?? 0 }}
      </div>
      <div class="text-[9px] text-ink-3 font-bold tracking-wider uppercase mt-0.5">TOTAL</div>
    </div>
    <div class="px-3 py-4 text-center">
      <div class="font-display text-xl font-bold text-gold-dark">
        {{ stats?.pending ?? 0 }}
      </div>
      <div class="text-[9px] text-ink-3 font-bold tracking-wider uppercase mt-0.5">PENDING</div>
    </div>
    <div class="px-3 py-4 text-center">
      <div class="font-display text-xl font-bold text-teal">{{ stats?.approved ?? 0 }}</div>
      <div class="text-[9px] text-ink-3 font-bold tracking-wider uppercase mt-0.5">APPROVED</div>
    </div>
    <div class="px-3 py-4 text-center">
      <div class="font-display text-xl font-bold text-coral">{{ stats?.rejected ?? 0 }}</div>
      <div class="text-[9px] text-ink-3 font-bold tracking-wider uppercase mt-0.5">REJECTED</div>
    </div>
  </section>

  <!-- Quick actions -->
  <div class="grid grid-cols-2 bg-white border-b border-line/50 divide-x divide-line/50 mt-4">
    <RouterLink
      to="/curator/submit"
      class="px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
    >
      <div class="w-10 h-10 rounded-[14px] bg-gold-light grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-gold-dark fill-none"
          stroke-width="2"
          stroke-linecap="round"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">Submit design</div>
        <div class="text-[11px] text-ink-3">Upload + tag</div>
      </div>
    </RouterLink>
    <RouterLink
      to="/curator/designers"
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
          <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold text-ink-1">Designers</div>
        <div class="text-[11px] text-ink-3">Attribution registry</div>
      </div>
    </RouterLink>
  </div>

  <!-- Recent submissions -->
  <section class="mt-5 bg-white">
    <div class="px-5 flex items-center justify-between mb-2">
      <h2 class="text-[10px] font-bold text-ink-3 tracking-wider">RECENT SUBMISSIONS</h2>
      <RouterLink to="/curator/library" class="text-[11px] font-bold text-gold-dark"
        >View all ›</RouterLink
      >
    </div>
    <div v-if="!recent.length" class="px-5 py-6 text-center text-[12px] text-ink-3">
      No submissions yet.
      <RouterLink to="/curator/submit" class="font-bold text-gold-dark ml-1"
        >Submit your first ›</RouterLink
      >
    </div>
    <div v-else class="bg-white border-y border-line/50">
      <RouterLink
        v-for="s in recent"
        :key="s.id"
        :to="`/curator/library/${s.id}`"
        class="flex px-5 py-3 items-center gap-3 border-t border-line/50 first:border-t-0 hover:bg-warm/40 transition-colors"
      >
        <div class="w-12 h-12 rounded-lg bg-warm overflow-hidden flex-shrink-0">
          <img
            v-if="s.images[0]"
            :src="s.images[0]"
            :alt="s.title"
            loading="lazy"
            class="w-full h-full object-cover"
          />
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-ink-1 truncate">{{ s.title }}</div>
          <div class="text-[11px] text-ink-3 mt-0.5 truncate">
            {{ s.designerName }} · {{ formatTimeAgo(s.createdAt) }}
          </div>
        </div>
        <span
          :class="[
            'text-[9px] font-bold px-2 py-1 rounded-md tracking-wider',
            statusTone(s.status),
          ]"
        >
          {{ s.status.toUpperCase() }}
        </span>
      </RouterLink>
    </div>
  </section>

  <div class="h-6" />
</template>
