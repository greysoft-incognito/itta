<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';

const items: NavItem[] = [
  { label: 'Home', to: '/tailor', icon: 'home' },
  { label: 'Requests', to: '/tailor/requests', icon: 'inbox' },
  { label: 'Jobs', to: '/tailor/jobs', icon: 'jobs' },
  { label: 'Listings', to: '/tailor/listings', icon: 'listings' },
  { label: 'Profile', to: '/tailor/profile', icon: 'profile' },
];

// Bottom nav shows on root tab pages only. Nested pages reclaim the bottom
// for a contextual <BottomActionBar>. Path-equality match.
// pb-[88px] is unconditional, both nav and action bar are ~the same height
// and either may occupy the bottom; the padding keeps content from sliding
// under whichever one is rendered.
const route = useRoute();
const isRoot = computed(() => items.some((i) => i.to === route.path));

// KeepAlive cache for the root tabs only — switching between Home / Requests
// / Jobs / Listings / Profile preserves scroll position, fetched lists, and
// form state instead of re-mounting + re-fetching every time. Detail/sub-
// pages aren't in the include list so they mount fresh on each visit.
const KEEP_ALIVE_ROOTS = [
  'TailorHomePage',
  'TailorRequestsListPage',
  'TailorJobsListPage',
  'TailorListingsPage',
  'TailorProfileEditorPage',
];
</script>

<template>
  <div class="min-h-screen pb-[88px]">
    <RouterView v-slot="{ Component }">
      <KeepAlive :include="KEEP_ALIVE_ROOTS">
        <component :is="Component" />
      </KeepAlive>
    </RouterView>
    <BottomNav v-if="isRoot" :items="items" />
  </div>
</template>
