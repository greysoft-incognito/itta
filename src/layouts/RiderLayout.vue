<script setup lang="ts">
// Rider shell. Single-purpose app: a rider signs in, goes on duty, takes one
// run at a time. Mobile-only by design — /rider is deliberately NOT in
// App.vue's desktop EXEMPT_PATHS, so a desktop viewport gets the
// ComingSoonDesktop screen, which is the right answer for a courier app.
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';

const items: NavItem[] = [
  { label: 'Runs', to: '/rider', icon: 'home' },
  { label: 'Active', to: '/rider/run', icon: 'jobs' },
  { label: 'Earnings', to: '/rider/earnings', icon: 'wallet' },
  { label: 'Profile', to: '/rider/profile', icon: 'profile' },
];

// Bottom nav shows on root tab pages only; nested pages reclaim the bottom
// for a contextual <BottomActionBar>. Same rule as the other role shells.
const route = useRoute();
const isRoot = computed(() => items.some((i) => i.to === route.path));
</script>

<template>
  <div class="min-h-screen pb-[88px]">
    <RouterView v-slot="{ Component, route: slotRoute }">
      <KeepAlive :max="20">
        <component :is="Component" :key="slotRoute.fullPath" />
      </KeepAlive>
    </RouterView>
    <BottomNav v-if="isRoot" :items="items" />
  </div>
</template>
